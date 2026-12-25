# Tests of the Stafly Android app

This branch holds only the tests that open the Stafly app on Android emulators of GitHub (Android 7 to 17),
tap through it and take pictures. It is not the site and changes nothing on it.

- `ci/walk.js` goes through the app; `ci/dev.js` are its hands and eyes; `ci/apptest.html` is a plain page to try the app's own parts on.
- `run.json` lists the Android versions. `apk/` holds test builds of the app.
- A push to this branch starts the tests; reports and pictures land on the branch `shots-app`, one folder for each Android.
