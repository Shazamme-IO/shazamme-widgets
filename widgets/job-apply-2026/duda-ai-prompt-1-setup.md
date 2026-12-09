Build the Content Editor for this widget, part 1 of 5. Create five tabs: "Setup", "Fields", "Consent", "Reminders" and "Wording". This prompt is for the first tab only, "Setup". Keep the keys exactly as written. Every field has a default, so the widget works with nothing filled in.

**Tab: Setup**

Pages
- Thank-you page | key: thankYouPage | type: text | default: /thank-you | help: Where the candidate goes after applying. A page on this site, for example /thank-you.
- Candidate dashboard page | key: dashboardPage | type: text | default: /dashboard | help: Where "View my applications" goes when the candidate has already applied.

Which job
- Always apply for one job | key: useSingleJob | type: toggle | default: false | help: Turn on only for a page that is about one fixed job. Normally the job comes from the link the candidate clicked.
- Job ID | key: jobID | type: text | default: (empty) | help: Only used when "Always apply for one job" is on.

Reading the CV
- Fill in the form from the CV | key: readCv | type: toggle | default: true | help: When a candidate adds their CV, it is read and the form is filled in for them to check. Files over 3MB are attached but not read.
- Server address | key: apiBase | type: text | default: https://shazamme-widgets-api.vercel.app | help: Leave as it is unless Shazamme support asks you to change it.

Accounts
- Apply without creating an account | key: useAnonymous | type: toggle | default: false | help: Off creates a Shazamme login for new candidates, the same as the Application Form. On applies without one.
