Build the Content Editor for this widget, part 5 of 5. This prompt is for the fifth tab only, "Wording". Keep the keys exactly as written.

**Tab: Wording**

Top of the form
- Heading | key: heading | type: text | default: Apply for {job} | help: {job} is replaced by the job title.
- Introduction | key: intro | type: textarea | default: Add your CV and we will fill in the form for you. You can check and change everything before you apply. | help: Shown under the heading.
- Greeting for signed-in candidates | key: greeting | type: text | default: Welcome back | help: Followed by the candidate's first name.

CV box
- CV box title | key: dropTitle | type: text | default: Drop your CV here or choose a file | help: The main line in the CV box.
- CV box hint | key: dropHint | type: text | default: PDF, Word or text, up to {size}MB | help: {size} is replaced by the largest file size.

Other ways to apply
- Show Apply with SEEK | key: showSeek | type: toggle | default: false | help: Needs SEEK set up for this site by Shazamme.
- Show the sign-in link | key: showSignIn | type: toggle | default: true | help: "Already have an account? Sign in" opens the site's login box.

Button
- Apply button text | key: applyButtonText | type: text | default: Submit application | help: The text on the button that sends the application.
