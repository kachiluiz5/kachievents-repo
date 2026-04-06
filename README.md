# Community Events Platform

A modern, full-stack application for managing community events, workshops, and meetups. This platform features real-time updates, event registration, subscription management, and a comprehensive admin dashboard.

## Features

- Real-time event timeline (upcoming and past events).
- Event registration with different ticket types.
- Subscription management for community members.
- Admin dashboard for event creation, editing, and deletion.
- Site settings management (banner, profile, timezone, etc.).
- Email notifications and reminders (via SMTP).
- Dark and light mode support.
- Responsive design for mobile and desktop.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Motion.
- **Backend:** Node.js, Express.
- **Database & Auth:** Firebase Firestore, Firebase Authentication.
- **Storage:** Firebase Storage.
- **Icons:** Hugeicons React, Lucide React.
- **Charts:** Recharts.

## Prerequisites

- Node.js (v18 or later).
- npm or yarn.
- A Firebase project.
- An SMTP server (e.g., Gmail, Brevo, Mailjet) for email notifications.

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd community-events-platform
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file in the root directory and fill in the required values based on `.env.example`.

4. Configure Firebase:
   - Create a new project in the [Firebase Console](https://console.firebase.google.com/).
   - Enable Firestore Database, Authentication (Google provider), and Storage.
   - Create a web app in your Firebase project and copy the configuration.
   - Create a file named `firebase-applet-config.json` in the root directory with your Firebase configuration:
     ```json
     {
       "apiKey": "YOUR_API_KEY",
       "authDomain": "YOUR_AUTH_DOMAIN",
       "projectId": "YOUR_PROJECT_ID",
       "storageBucket": "YOUR_STORAGE_BUCKET",
       "messagingSenderId": "YOUR_MESSAGING_SENDER_ID",
       "appId": "YOUR_APP_ID",
       "firestoreDatabaseId": "(default)"
     }
     ```

5. Deploy Firestore Rules:
   Copy the contents of `firestore.rules` and paste them into the Rules tab of your Firestore database in the Firebase Console.

6. Deploy Storage Rules:
   Copy the contents of `storage.rules` and paste them into the Rules tab of your Storage bucket in the Firebase Console.

## Configuration

### Admin Access

To grant admin access to a user:
1. Sign in to the application with the user's Google account.
2. In the Firebase Console, go to Firestore and create a document in the `users` collection.
3. Set the document ID to the user's UID (found in the Authentication tab).
4. Add a field `role` with the value `admin`.
5. Add a field `email` with the user's email address.

Alternatively, you can modify the `isAdmin` function in `firestore.rules` and `src/App.tsx` to include your email address as a default admin.

### Email Setup

The application uses `nodemailer` to send emails. Configure the SMTP settings in your `.env` file to enable welcome emails, reminders, and broadcasts.

## Development

Run the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

## Building for Production

Build the application:
```bash
npm run build
```

The production-ready files will be in the `dist` directory.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
