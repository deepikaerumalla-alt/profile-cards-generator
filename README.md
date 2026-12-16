# Profile Cards

A form-based web application that turns user details into shareable profile cards. The Express server validates and tidies the submitted information, stores profiles and generates individual profile pages using safe HTML.

**Live app:** Add your Render deployment link after deployment.

**Built for:** Workora Full Stack Development – Task 2 (User Profile Card Generator)

## What it does

- Provides a live profile preview while typing.
- Validates user information on the server.
- Displays error messages next to incorrect fields.
- Removes duplicate skills and unnecessary spaces.
- Generates a unique shareable page for every profile.
- Protects against HTML injection and unsafe links.
- Allows users to copy and share their profile card link.
- Displays recently created profiles.

## Technologies used

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- JSON file storage

## Start it on your computer

1. Install Node.js 22 or newer.
2. Open this project folder in the terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000` in your browser.

## API

| Method | Address | What it does |
|---|---|---|
| GET | `/api/profiles` | Returns the 12 newest profiles. |
| POST | `/api/profiles` | Creates and saves a profile. Returns 201 if successful or 400 if validation fails. |
| GET | `/p/:slug` | Displays an individual profile card page or a 404 page. |

Errors are returned as JSON with an error message and field-specific validation details when applicable.

## How I checked it

- Ran `npm run check` to test the API.
- All 15 out of 15 automated checks passed.
- Tested the profile form and live preview manually.
- Created a profile and opened its individual shareable page.
- Verified that the profile name, bio and skills appeared correctly.
- Checked that the recently created profiles were displayed.

## What this project taught me

This project helped me understand how to connect a frontend application with a Node.js and Express backend. I learned how to validate user input, store profile information, create dynamic HTML pages and protect against HTML injection. One challenging part was connecting the form submission to the backend and fixing the profile storage functionality.

## Future improvements

- Add user authentication.
- Use a database such as MongoDB or PostgreSQL.
- Add profile editing and deletion.
- Provide more profile card designs.