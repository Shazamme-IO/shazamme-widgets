Build the Content Editor for this widget, part 2 of 5. This prompt is for the second tab only, "Fields". Keep the keys exactly as written.

**Tab: Fields**

Contact details
- Show phone | key: showPhone | type: toggle | default: true | help: Shows the phone number field.
- Phone is required | key: requirePhone | type: toggle | default: true | help: Candidates can't apply without a phone number.
- Check phone numbers | key: validatePhoneNumber | type: toggle | default: true | help: Checks the number is real and formats it with its country code.
- Default phone country | key: defaultPhoneCountry | type: text | default: AU | help: Two letters, for example AU, NZ, GB or US. Used when a candidate types a local number.
- Ask to confirm the email | key: showConfirmEmail | type: toggle | default: false | help: Adds a second email field that must match the first.
- Show country and city | key: showLocation | type: toggle | default: true | help: Shows where the candidate lives.
- Show LinkedIn profile | key: showLinkedIn | type: toggle | default: true | help: Shows a LinkedIn profile field.

Profile
- Show experience | key: showExperience | type: toggle | default: true | help: The candidate's roles, filled in from the CV and editable.
- Show education | key: showEducation | type: toggle | default: true | help: The candidate's qualifications, filled in from the CV and editable.
- Show skills | key: showSkills | type: toggle | default: true | help: Skills as tags, filled in from the CV and editable.
- Send the profile to the ATS | key: profileToSummary | type: toggle | default: true | help: Adds the experience, education, skills, location and LinkedIn link to the candidate's summary, so recruiters see them without opening the CV.

Files
- Resume is required | key: requireResume | type: toggle | default: true | help: Candidates can't apply without a resume.
- Show cover letter | key: showCoverLetter | type: toggle | default: true | help: An optional cover letter, typed in or uploaded.
- Allowed file types | key: allowedResumeTypes | type: text | default: pdf,doc,docx | help: Leave empty for PDF and Word. You can only narrow this list (for example pdf), not add other types.
- Largest file (MB) | key: maxUploadSize | type: number | default: 10 | help: Between 1 and 10.

Questions
- Show screening questions | key: showScreeningQuestions | type: toggle | default: true | help: Shows the job's screening questions when the job has any.
