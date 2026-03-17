# 🚀 SmartDoubt AI Setup & Deployment Guide

This guide will walk you through setting up and deploying your full-stack AI-powered doubt-solving platform.

## 1. Firebase Console Configuration

Go to the [Firebase Console](https://console.firebase.google.com/) and perform the following:

### Authentication
- Enable **Email/Password** provider.
- Enable **Google** sign-in provider.

### Firestore Database
- Create a database in **Production Mode**.
- The security rules are already provided in `firestore.rules` and will be applied during deployment.

### Firebase Storage
- Enable Storage.
- This is used for uploading question images/diagrams.

---

## 2. Environment Variables

Create or update your `.env` file in the root directory:

```env
# Gemini API Key for AI Answers (Required for Genkit)
GOOGLE_GENAI_API_KEY=your_gemini_api_key_here
```

*Note: You can get a Gemini API key from the [Google AI Studio](https://aistudio.google.com/).*

---

## 3. Local Development

To run the app locally with the real Firebase backend:

```bash
npm run dev
```

---

## 4. Deployment to Firebase

SmartDoubt AI is configured for **Firebase App Hosting**, which is the modern way to host Next.js apps on Firebase with full SSR and Server Actions support.

### Step 1: Initialize App Hosting
Ensure you have the latest Firebase CLI installed:
```bash
npm install -g firebase-tools
```

Log in and initialize:
```bash
firebase login
firebase init apphosting
```

### Step 2: Connect your GitHub Repository
Follow the CLI prompts to connect your repository. Firebase will automatically set up a CI/CD pipeline.

### Step 3: Configure Secrets
Since this app uses Genkit/Gemini, you must add your API key to the App Hosting secrets:
```bash
firebase apphosting:secrets:set GOOGLE_GENAI_API_KEY
```

### Step 4: Deploy Rules
Apply your Firestore security rules:
```bash
firebase deploy --only firestore:rules
```

---

## 5. Security Rules Overview

The system implements strict **Authorization Independence**:
- **Public Read**: Anyone can view questions and answers.
- **Owner-Only Writes**: Users can only edit or delete their own questions/answers.
- **Vote Integrity**: Composite IDs (`userId_entityId`) prevent duplicate voting at the database level.
- **Gamification Protection**: Security rules prevent users from modifying their own points directly; points are awarded via server-side logic triggers (simulated in this prototype via client-side operations following strict patterns).

---

## 6. Monitoring AI Costs
AI answers are cached in Firestore. When a user asks a question, the system first checks if an AI answer already exists for that `questionId` before calling the Gemini API again. This significantly reduces latency and token usage.
