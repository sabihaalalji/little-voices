# Little Voices

**Every little voice has a big story!**

Little Voices is a child-friendly speech therapy support platform designed to help children practise their speech between therapy appointments. It connects children, parents and therapists in one platform, making it easier to manage activities, practise pronunciation and monitor progress.

## Features

- **Parent dashboard:** Create and manage child profiles, connect children with approved therapists and monitor their progress.
- **Child dashboard:** Access assigned activities, practise target words, explore interactive learning features and track achievements.
- **Therapist dashboard:** View assigned children, create speech activities, monitor pronunciation progress and review completed activities.
- **Admin dashboard:** Manage therapist applications and approve or reject therapist registrations.
- **Speech practice:** Use the microphone to record a child's pronunciation and receive automated pronunciation feedback.
- **Progress tracking:** Save practice results and make progress information available to the relevant users.
- **Authentication:** Register and log in using Firebase Authentication.
- **Light and dark themes:** Switch between application themes.

## Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| JavaScript | Application functionality |
| CSS | Styling and responsive layouts |
| React Router | Page navigation and protected routes |
| Firebase Authentication | User registration and login |
| Cloud Firestore | Cloud database |
| Pronunciada | Pronunciation assessment |
| WebAssembly and ONNX | Running the pronunciation model |
| Vite | Development server and build tool |
| Vercel | Application deployment |

## User Roles

- **Parent:** Manages child profiles and monitors their learning progress.
- **Child:** Completes assigned activities and practises speech.
- **Therapist:** Assigns activities and reviews children's progress.
- **Admin:** Approves therapist accounts.

Children use profiles managed by their parents rather than needing separate login accounts.

## Getting Started

### Prerequisites

- Node.js
- npm
- A Firebase project with Authentication and Cloud Firestore configured.

### Installation

Clone the repository:

```bash
git clone https://github.com/sabihaalalji/little-voices.git
```

Navigate into the project:

```bash
cd little-voices
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## Firebase Setup

Little Voices uses Firebase Authentication and Cloud Firestore.

To run the application, configure the Firebase project settings in the Firebase configuration file and ensure the required Authentication providers and Firestore database are enabled.

Configure Firestore Security Rules to restrict access according to user roles and data ownership.

## Deployment

Little Voices is deployed using **Vercel**.

To deploy:

1. Push the project to GitHub.
2. Sign in to Vercel.
3. Import the `little-voices` GitHub repository.
4. Select Vite as the framework if it is not detected automatically.
5. Set the build command to `npm run build`.
6. Set the output directory to `dist`.
7. Configure any required environment variables.
8. Deploy the project.

For React Router page refreshes to work correctly, add a `vercel.json` file in the project root with the following configuration:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/"
    }
  ]
}
```

## Project Purpose

Little Voices aims to make speech practice more accessible, engaging and consistent between therapy appointments. It supports communication between parents and therapists while giving children a welcoming space to practise and celebrate their progress.

**Note:** Automated pronunciation feedback is intended as a practice aid. It does not replace assessment or guidance from a qualified speech-language therapist.

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.