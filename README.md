# HomeQuest

A comprehensive tool designed to streamline your moving process. Track rental house offers, manage your moving to-do list, and keep your schedule organized with a built-in calendar and category management.

## 🚀 Features

### 🏠 House Tracker
- **Property Management**: Add, edit, and delete rental property listings.
- **Image Support**: Upload and view up to 8 photos per property with a built-in carousel.
- **Advanced Filtering**: Filter houses by price range, bedrooms, bathrooms, location, and furnished status.
- **Interactive Map**: Visualize property locations on a custom map of Reunion Island.

### ✅ To-Do List
- **Multiple Views**: Switch between List, Category, and Timeline views to visualize your progress.
- **Markdown Import**: Easily import tasks from markdown text.
- **Categorization**: Group tasks by custom categories to stay organized.
- **Mobile Optimized**: A responsive interface designed for use on the go.

### 📅 Calendar & Events
- **Monthly View**: Track important dates and deadlines.
- **Event Management**: Create and categorize events like key handovers or viewing appointments.

### 🏷️ Category Manager
- **Customization**: Create custom categories with unique colors that apply across tasks and events.

## 🛠️ Tech Stack

- **Frontend**: React 18 with Vite
- **Styling**: Tailwind CSS
- **Database & Auth**: Firebase (Firestore & Authentication)
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **Data Visualization**: D3.js (for Map)

## ⚙️ Setup & Installation

### Prerequisites
- Node.js (v18 or higher)
- A Firebase project

### Environment Variables
Create a `.env` file in the root directory and add your Firebase configuration:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_DATABASE_ID=your_database_id
```

### Installation
1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## 🔒 Security
This app uses **Firestore Security Rules** to ensure that users can only access their own data. All queries are scoped to the authenticated user's ID.

## 📄 License
This project is licensed under the MIT License.
