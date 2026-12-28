import { describe, it, expect } from 'vitest';
import { base64Bytes, cvAccept, cvExtensions, cvFileProblem, cvMaxMb, cvMessage, cvRule, isCvQuestion } from './cv-upload';

const MB = 1024 * 1024;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

describe('cvFileProblem', () => {
  it('accepts PDF, DOC and DOCX with their own MIME types', () => {
    expect(cvFileProblem({ name: 'Jane CV.pdf', size: MB, type: 'application/pdf' })).toBeNull();
    expect(cvFileProblem({ name: 'cv.doc', size: MB, type: 'application/msword' })).toBeNull();
    expect(cvFileProblem({ name: 'CV.DOCX', size: MB, type: DOCX })).toBeNull();
  });

  it('accepts an allowed extension when the browser sends no type or a generic one', () => {
    expect(cvFileProblem({ name: 'cv.docx', size: MB, type: '' })).toBeNull();
    expect(cvFileProblem({ name: 'cv.pdf', size: MB, type: 'application/octet-stream' })).toBeNull();
    expect(cvFileProblem({ name: 'cv.pdf', size: MB })).toBeNull();
  });

  it('refuses the December incidents: an .mp4 video and .odt files', () => {
    expect(cvFileProblem({ name: 'my-cv.mp4', size: MB, type: 'video/mp4' })).toBe('type');
    expect(cvFileProblem({ name: 'Blank-Doc.odt', size: 4000, type: 'application/vnd.oasis.opendocument.text' })).toBe('type');
  });

  it('refuses a renamed file whose MIME type gives it away', () => {
    expect(cvFileProblem({ name: 'cv.pdf', size: MB, type: 'video/mp4' })).toBe('type');
    expect(cvFileProblem({ name: 'cv.docx', size: MB, type: 'application/pdf' })).toBe('type');
    expect(cvFileProblem({ name: 'cv.doc', size: MB, type: 'image/jpeg' })).toBe('type');
  });

  it('refuses no file, no extension, and other document types', () => {
    expect(cvFileProblem(null)).toBe('type');
    expect(cvFileProblem({ name: 'resume', size: MB, type: '' })).toBe('type');
    for (const name of ['cv.rtf', 'cv.txt', 'cv.pages', 'cv.jpg', 'cv.pdf.exe']) expect(cvFileProblem({ name, size: MB })).toBe('type');
  });

  it('refuses files over the limit and keeps a file exactly at it', () => {
    expect(cvFileProblem({ name: 'cv.pdf', size: 10 * MB, type: 'application/pdf' })).toBeNull();
    expect(cvFileProblem({ name: 'cv.pdf', size: 10 * MB + 1, type: 'application/pdf' })).toBe('size');
  });

  it('checks the type before the size', () => {
    expect(cvFileProblem({ name: 'big.mp4', size: 200 * MB, type: 'video/mp4' })).toBe('type');
  });
});

describe('site settings narrow the shared rule, never widen it', () => {
  it('keeps the shared list when the site sets nothing usable', () => {
    expect(cvExtensions()).toEqual(['pdf', 'doc', 'docx']);
    expect(cvExtensions('')).toEqual(['pdf', 'doc', 'docx']);
    expect(cvExtensions('odt, rtf')).toEqual(['pdf', 'doc', 'docx']);
  });

  it('keeps only the shared types a site lists', () => {
    expect(cvExtensions('pdf, .DOCX, odt, txt')).toEqual(['pdf', 'docx']);
    expect(cvExtensions(['pdf', 'pdf'])).toEqual(['pdf']);
  });

  it('caps the size at the shared limit', () => {
    expect(cvMaxMb()).toBe(10);
    expect(cvMaxMb('25')).toBe(10);
    expect(cvMaxMb('5')).toBe(5);
    expect(cvMaxMb('0')).toBe(10);
    expect(cvMaxMb('abc')).toBe(10);
  });

  it('applies a narrowed rule', () => {
    const rule = cvRule('pdf', '2');
    expect(cvFileProblem({ name: 'cv.docx', size: MB, type: DOCX }, rule)).toBe('type');
    expect(cvFileProblem({ name: 'cv.pdf', size: 3 * MB, type: 'application/pdf' }, rule)).toBe('size');
  });
});

describe('cvAccept and cvMessage', () => {
  it('gives the accept attribute Rick asked for', () => {
    expect(cvAccept()).toBe(`.pdf,.doc,.docx,application/pdf,application/msword,${DOCX}`);
    expect(cvAccept(cvRule('pdf'))).toBe('.pdf,application/pdf');
  });

  it('words the message plainly for each kind of file', () => {
    expect(cvMessage()).toBe('Please upload your CV as a PDF or Word document (max 10 MB)');
    expect(cvMessage('cover')).toBe('Please upload your cover letter as a PDF or Word document (max 10 MB)');
    expect(cvMessage('cv', cvRule('docx', '5'))).toBe('Please upload your CV as a Word document (max 5 MB)');
  });
});

describe('base64Bytes', () => {
  it('measures the bytes behind base64 text', () => {
    expect(base64Bytes(Buffer.from('hello world').toString('base64'))).toBe(11);
    expect(base64Bytes(Buffer.alloc(1000).toString('base64'))).toBe(1000);
    expect(base64Bytes('')).toBe(0);
  });
});

describe('isCvQuestion', () => {
  it('spots CV, resume and cover letter questions', () => {
    for (const q of ['Upload your CV', 'Please attach your résumé', 'Resume', 'Your cover letter (optional)', 'C.V. please', '<p>Attach a <b>CV</b></p>'])
      expect(isCvQuestion(q)).toBe(true);
  });

  it('leaves other file questions alone', () => {
    for (const q of ['Upload your driver licence', 'Photo ID', 'Certificates', 'Do you resumed work?', 'CVV code', '', null])
      expect(isCvQuestion(q)).toBe(false);
  });
});
