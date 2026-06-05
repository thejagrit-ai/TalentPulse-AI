# Enterprise Talent Recruitment Suite

A modern, full-stack recruitment platform designed to streamline the hiring process with intelligent career mentorship, comprehensive candidate management, and real-time job tracking.

## Features

- **Candidate Portal**: Dedicated dashboard for job applications, profile management, and application tracking
- **AI Career Coach**: Intelligent mentorship system providing personalized interview tips, resume feedback, and career guidance
- **Job Management**: Create, manage, and track job postings with detailed requirements and qualifications
- **Real-time Updates**: Instant notifications and status updates for applications and job postings
- **Secure Authentication**: Robust Firebase-based authentication with role-based access control
- **Responsive Design**: Modern UI built with Tailwind CSS, optimized for desktop and mobile devices

## Tech Stack

### Frontend
- **React 19** - UI framework
- **TypeScript** - Type safety and better DX
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Icon library

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **TypeScript** - Type-safe backend code

### Database & Services
- **Firebase Firestore** - NoSQL database for data persistence
- **Firebase Authentication** - Secure user authentication
- **Google Generative AI** - Intelligent mentorship and coaching

### Deployment
- **Vercel** - Production deployment platform

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Firebase project credentials
- Google Generative AI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/thejagrit-ai/enterprise-talent-recruitment-suite.git
   cd enterprise-talent-recruitment-suite
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd functions && npm install && cd ..
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` and add your credentials:
   - Firebase API credentials
   - Google Generative AI API key

4. **Start development server**
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`

## Project Structure

```
├── src/
│   ├── components/          # React components
│   │   ├── AdminDashboard.tsx
│   │   ├── CandidateDashboard.tsx
│   │   ├── AuthForm.tsx
│   │   ├── Navbar.tsx
│   │   └── PublicHomepage.tsx
│   ├── services/            # External service integrations
│   │   ├── db.ts           # Firebase setup
│   │   └── ai.ts           # AI service configuration
│   ├── types.ts            # TypeScript type definitions
│   ├── main.tsx            # React entry point
│   └── index.css           # Global styles
├── api/                     # Serverless API routes
│   ├── ai/
│   │   └── chat.ts         # AI coaching endpoint
│   └── shared/
│       └── ai.ts           # Shared AI utilities
├── functions/              # Firebase Cloud Functions
├── server.ts              # Express server
├── vite.config.ts         # Vite configuration
├── tsconfig.json          # TypeScript configuration
└── firestore.rules        # Firestore security rules
```

## Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Environment Variables

Create a `.env.local` file based on `.env.example`:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
GEMINI_API_KEY=...
```

## Features in Detail

### Candidate Dashboard
- View available job opportunities
- Apply for positions
- Track application status
- Access AI Career Coach for personalized guidance
- View interview tips and resume feedback

### Admin Dashboard
- Manage job postings
- Review applications
- Monitor candidate activity
- View recruitment metrics

### Career Coaching System
The intelligent coaching system provides:
- Interview preparation guidance
- Resume and cover letter reviews
- Career development advice
- Role-specific tips and strategies

## Security

- Firebase Firestore security rules enforce role-based access control
- Sensitive data (API keys, credentials) are stored in environment variables
- Authentication is handled securely through Firebase Auth
- All sensitive routes require proper authentication

## Deployment

The application is configured for deployment on Vercel:

```bash
# Build and deploy
npm run build
vercel deploy --prod
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/YourFeature`)
3. Commit your changes (`git commit -m 'Add YourFeature'`)
4. Push to the branch (`git push origin feature/YourFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For issues, questions, or suggestions, please open an issue on GitHub or contact the development team.
* Firebase Authentication
* Firestore security rules
* Admin privilege protection
* Verified recruiter workflows
* Zero-trust data access model

---

## 🛠️ Tech Stack

### Frontend

* React 19
* TypeScript
* Vite
* Tailwind CSS
* Recharts
* Lucide React

### Backend

* Node.js
* Express.js
* Gemini AI API

### Database & Authentication

* Firebase Authentication
* Cloud Firestore
* Firebase Hosting

### AI Services

* Google Gemini AI

---

## 📂 Project Structure

```bash
TalentPulse-AI/
├── src/
├── server.ts
├── package.json
├── firebase.json
├── firestore.rules
├── vite.config.ts
├── .env.local
└── README.md
```

---

## ⚙️ Installation

Clone the repository:

```bash
git clone https://github.com/yourusername/TalentPulse-AI.git
cd TalentPulse-AI
```

Install dependencies:

```bash
npm install
```

Create an environment file:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Run the development server:

```bash
npm run dev
```

---

## 🔑 Environment Variables

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Never commit your API keys to GitHub.

---

## 🚀 Deployment

### Vercel

1. Push project to GitHub.
2. Import repository into Vercel.
3. Add environment variables.
4. Deploy.

### Firebase

```bash
firebase deploy
```

---

## 📊 Core Modules

* Authentication System
* Candidate Profiles
* Resume Analysis Engine
* ATS Scoring System
* Job Management
* Recruiter Verification
* Application Tracking
* Admin Control Panel
* AI Career Insights

---

## 🔮 Future Enhancements

* Video interview scheduling
* AI interview assistant
* Skill assessments
* Company profiles
* Real-time chat
* Advanced analytics
* Multi-language support
* Resume builder

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Open a pull request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

Jagrit Sharma

Built with React, Firebase, TypeScript, and Gemini AI.
