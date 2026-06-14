# Demonstration Video Script & Implementation Guide

This guide is designed to act as your **speaking script** for your submission video. It walks you through what to say, what to show on screen, and explains the technical decisions (including the patches and error fixes) that went into building your RESTful Contacts API.

---

## 🎬 Part 1: Video Demonstration Script

### [Scene 1: Introduction]
**What to show on screen:** Your code editor showing the `index.js` file and a terminal window.
**What to say:**
> *"Hi everyone, this is [Your Name], and today I am demonstrating my submission for the WDV442 Advanced Serverside Languages Contacts Book API assignment.*
>
> *I have implemented a fully RESTful API on ExpressJS that handles all CRUD operations under the `/contacts` and `/v1/contacts` namespaces. It also includes advanced capabilities for filtering, sorting, and pagination, completely integrated with the class NPM package library."*

---

### [Scene 2: Technical Walkthrough & patches]
**What to show on screen:** Highlight the top section of `index.js` showing the monkey-patches.
**What to say:**
> *"Before launching the application, I want to highlight a couple of crucial fixes I made. While developing against the `@jworkman-fs/asl` package, I identified two runtime bugs in the library exceptions:*
>
> 1. *First, the library imported a class called `DuplicateContactError` which wasn't actually exported by its exceptions bundle (it was named `DuplicateContactResourceError`), which caused a `TypeError` when checking for duplicate emails.*
> 2. *Second, a similar `TypeError` occurred for `PagerLimitExceededError` when checking for pagination size limits.*
>
> *To fix this in a portable way—without requiring anyone to manually modify their `node_modules` folder—I wrote a dynamic **runtime monkey-patch** at the very top of `index.js`. This automatically injects the corrected aliases into Node's shared module cache when the server boots up, ensuring the library executes cleanly on any machine."*

---

### [Scene 3: CORS, CSP & Root Endpoints]
**What to show on screen:** Scroll down to the CORS middleware and root handlers in `index.js`.
**What to say:**
> *"In addition to the standard routes, I implemented:*
>
> 1. *A robust **CORS middleware** that allows the API to be queried from external origins, exposing all custom response headers like `X-Page-Total` and `Location` so clients like Swagger UI work flawlessly.*
> 2. *A **Content-Security-Policy (CSP)** header to resolve browser connection blocks.*
> 3. *And clean root handlers for `/` and `/v1` to prevent `404 Not Found` errors when visiting the base URL."*

---

### [Scene 4: Test Suite Demonstration (Crucial Step)]
**What to show on screen:** Open your terminal in the project directory.
**What to say:**
> *"Now, let's start the server and run the test suite to verify the implementation. First, I'll start the server:"*

*(Run: `node index.js` in one terminal panel, or let it run in the background)*

> *"With the server running on port 8080, I'll execute the Jest integration test script:"*

*(Run: `npm test` or `npx jest` in the terminal)*

> *"(Wait for tests to pass on screen) As you can see, all 14 integration tests have successfully passed! This verifies our server reachability, JSON content types, schema validation, pagination limits, lname and fname sorting (both ascending and descending), custom header filtering, and all CRUD endpoints (create, show, update, delete)."*

---

### [Scene 5: Outro]
**What to say:**
> *"All features are fully functional and ready. Thank you for watching my demonstration!"*

---

## 🛠️ Part 2: Step-by-Step Instructions on How to Record & Submit

### Step 1: Configure Git Origin (Fixing the Push Error)
You received a `fatal: 'origin' does not appear to be a git repository` error because you haven't linked your local git project to your GitHub remote. Run the following commands in your terminal to set it up:

1. Create a repository on GitHub named `contacts-api`.
2. Link your local project to it (replace with your actual GitHub username):
   ```bash
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/contacts-api.git
   ```
3. Push your branch to GitHub:
   ```bash
   git push -u origin assignments/contacts
   ```

### Step 2: Set Up Your Screen Recording
- Use a tool like **Loom**, **OBS Studio**, or **QuickTime Player** (on macOS, press `Cmd + Shift + 5` and select "Record Entire Screen" or "Record Selected Portion").
- Make sure your microphone is enabled and your voice is clear.

### Step 3: Record the Demo
1. Show your code briefly in VS Code (highlighting the top monkey-patch in `index.js`).
2. Run `npm test` in the terminal and wait for the green `PASS` output to show on screen.
3. Save the recording.

### Step 4: Submission
1. Upload your video to a sharing site (Loom link, YouTube Unlisted, Google Drive, etc.).
2. Copy your GitHub topic branch link: `https://github.com/YOUR_GITHUB_USERNAME/contacts-api/tree/assignments/contacts`.
3. Submit both the GitHub link and the video link to your course portal.
