// @vitest-environment jsdom
// Runs the real screening-question and email-check bodies from legacy.js (#349).

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');

function constant(name: string): string {
  const line = src.split('\n').find((l) => l.startsWith(`const ${name} =`));
  if (!line) throw new Error(`constant not found: ${name}`);
  return line;
}

function body(marker: string): string {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error(`marker not found: ${marker}`);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`unbalanced braces after ${marker}`);
}

type Api = {
  screeningQuestionList: (res: unknown) => Array<Record<string, unknown>>;
  checkEmailSignInMethods: (email: string) => Promise<unknown>;
};

function load(shazamme: unknown): Api {
  // eslint-disable-next-line no-new-func
  return new Function('shazamme', `${body('function screeningQuestionList(res) {')}\n${body('function checkEmailSignInMethods(email) {')}\nreturn { screeningQuestionList, checkEmailSignInMethods };`)(
    shazamme,
  ) as Api;
}

describe('screeningQuestionList', () => {
  const { screeningQuestionList } = load({});
  const q = { screeningQuestionID: 'q1', question: 'Licence?', questionType: 'Yes/No', options: [] };

  it('reads the V2 collection shape', () => {
    expect(screeningQuestionList([{ page_item_url: 'question-q1', data: q }])).toEqual([q]);
  });

  it('reads the legacy {status, response} shape', () => {
    expect(screeningQuestionList({ status: true, response: [q] })).toEqual([q]);
  });

  it('drops items that are not questions', () => {
    expect(screeningQuestionList([{ page_item_url: 'x', data: { question: 'no id' } }, 'oops', null])).toEqual([]);
  });

  it('answers empty for a failed or missing response', () => {
    expect(screeningQuestionList({ status: false, msg: 'nope' })).toEqual([]);
    expect(screeningQuestionList(undefined)).toEqual([]);
    expect(screeningQuestionList([])).toEqual([]);
  });
});

describe('checkEmailSignInMethods', () => {
  it('rejects instead of throwing when Firebase is missing from the page', async () => {
    const { checkEmailSignInMethods } = load({
      firebase: () => { throw new ReferenceError('firebase is not defined'); },
    });

    await expect(checkEmailSignInMethods('a@b.co')).rejects.toThrow('firebase is not defined');
  });

  it('passes the Firebase answer through', async () => {
    const { checkEmailSignInMethods } = load({
      firebase: () => ({ validateEmail: (e: string) => Promise.resolve([`password:${e}`]) }),
    });

    await expect(checkEmailSignInMethods('a@b.co')).resolves.toEqual(['password:a@b.co']);
  });
});

type Form = {
  questionElement: (q: Record<string, unknown>) => string;
  validateScreeningQuestions: () => boolean;
  screeningAnswers: () => { screeningTemplateID: string; values: Array<Record<string, unknown>> } | undefined;
};

const OPT_A = '11111111-1111-4111-8111-111111111111';
const OPT_B = '22222222-2222-4222-8222-222222222222';

function form(questions: Array<Record<string, unknown>>): Form {
  document.body.innerHTML = '<div id="w"><div data-rel="screening-fields" data-template-id="tpl-1"></div></div>';
  // eslint-disable-next-line no-new-func
  new Function(JQUERY)();
  const $ = (window as unknown as { jQuery: (s: unknown) => { find: (s: string) => { append: (h: string[]) => void } } }).jQuery;
  const element = document.getElementById('w');
  // eslint-disable-next-line no-new-func
  const api = new Function('$', 'element', `${constant('escapeQuestionText')}\n${constant('screeningNumber')}\n${body('function questionElement(q) {')}\n${body('function validateScreeningQuestions() {')}\n${body('function screeningAnswers() {')}\nreturn { questionElement, validateScreeningQuestions, screeningAnswers };`)(
    $, element,
  ) as Form;
  $(element).find('[data-rel=screening-fields]').append(questions.map((q) => api.questionElement(q)));
  return api;
}

const set = (sel: string, value: string) => { (document.querySelector(sel) as HTMLInputElement).value = value; };
const check = (sel: string) => { (document.querySelector(sel) as HTMLInputElement).checked = true; };

describe('screening answers', () => {
  const questions = [
    { screeningQuestionID: 'q-text', questionType: 'Text', question: 'Name?', options: [] },
    { screeningQuestionID: 'q-num', questionType: 'Number', question: 'Years?', options: [] },
    { screeningQuestionID: 'q-bool', questionType: 'Boolean', question: 'Licence?', options: [] },
    { screeningQuestionID: 'q-list', questionType: 'List', question: 'Shift?', options: [{ screeningQuestionOptionsID: OPT_A, option: 'Day' }] },
    { screeningQuestionID: 'q-radio', questionType: 'Radio', question: 'Site?', options: [{ screeningQuestionOptionsID: OPT_A, option: 'A' }, { screeningQuestionOptionsID: OPT_B, option: 'B' }] },
  ];

  it('collects every answer in the shape Apply Job reads', () => {
    const f = form(questions);
    set('[data-qid=q-text]', ' Sam ');
    set('[data-qid=q-num]', '4');
    check('[data-qid=q-bool]');
    set('[data-qid=q-list]', OPT_A);
    check(`[data-qid=q-radio][value="${OPT_B}"]`);

    expect(f.validateScreeningQuestions()).toBe(true);
    expect(f.screeningAnswers()).toEqual({
      screeningTemplateID: 'tpl-1',
      values: [
        { screeningQuestionID: 'q-text', answerText: 'Sam' },
        { screeningQuestionID: 'q-num', answerNum: 4 },
        { screeningQuestionID: 'q-bool', answerBoolean: 1 },
        { screeningQuestionID: 'q-list', answerUUID: OPT_A },
        { screeningQuestionID: 'q-radio', answerUUID: OPT_B },
      ],
    });
  });

  it('blocks Apply when a list, radio or number question is left blank', () => {
    const f = form(questions);
    set('[data-qid=q-text]', 'Sam');
    expect(f.validateScreeningQuestions()).toBe(false);

    set('[data-qid=q-list]', OPT_A);
    expect(f.validateScreeningQuestions()).toBe(false);

    check(`[data-qid=q-radio][value="${OPT_A}"]`);
    expect(f.validateScreeningQuestions()).toBe(false);

    set('[data-qid=q-num]', '2');
    expect(f.validateScreeningQuestions()).toBe(true);
  });

  it('shows question and option text as text, not markup', () => {
    form([{ screeningQuestionID: 'q-x', questionType: 'Radio', question: '<img src=x onerror=alert(1)>', options: [{ screeningQuestionOptionsID: OPT_A, option: '<b>A</b>' }] }]);
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('b')).toBeNull();
    expect(document.body.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('renders a List or Radio question that came without options', () => {
    form([{ screeningQuestionID: 'q-l', questionType: 'List', question: 'Shift?' }]);
    expect(document.querySelector('[data-qid=q-l]')).not.toBeNull();
  });

  it('lets an optional question be left blank', () => {
    const f = form([
      { screeningQuestionID: 'q-opt', questionType: 'Number', question: 'Years?', isMandatory: false, options: [] },
      { screeningQuestionID: 'q-req', questionType: 'Text', question: 'Name?', isMandatory: true, options: [] },
    ]);
    expect(f.validateScreeningQuestions()).toBe(false);

    set('[data-qid=q-req]', 'Sam');
    expect(f.validateScreeningQuestions()).toBe(true);
    expect(f.screeningAnswers()?.values).toEqual([{ screeningQuestionID: 'q-req', answerText: 'Sam' }]);
  });

  it('sends no answers when no questions rendered', () => {
    expect(form([]).screeningAnswers()).toBeUndefined();
  });
});
