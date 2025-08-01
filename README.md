# Speech Text Project

## Project info

This is a standalone project built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Express backend server for transcription API

## How can I edit this code?

You can work locally using your preferred IDE. The only requirement is having Node.js & npm installed.

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm install

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

## How can I deploy this project?

### Frontend deployment to Netlify

1. Build the frontend project:

```sh
npm run build
```

2. Deploy the contents of the `dist` folder to Netlify as a static site. You can do this by:

- Dragging and dropping the `dist` folder in the Netlify dashboard.
- Or connecting your GitHub repository to Netlify and setting the build command to `npm run build` and the publish directory to `dist`.

### Backend deployment

The backend server is an Express app located in `server.js`. It handles audio transcription and data storage.

You need to deploy this backend separately on a Node.js hosting platform such as Heroku, Render, Railway, or similar.

After deploying the backend, update your frontend API calls to point to the backend server URL.

## Custom domain

You can configure custom domains on Netlify and your backend hosting platform as needed.

## Additional notes

- Make sure to configure environment variables for both frontend and backend as required.
- The backend requires environment variables such as `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, and `DEEPGRAM_API_KEY`.
