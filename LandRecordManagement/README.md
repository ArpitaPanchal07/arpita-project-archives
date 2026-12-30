# LandSphere – Land Record Management System

A MERN stack web application designed to simplify land record management and ownership transfer through a role-based platform.

## Overview

LandSphere provides a centralized platform for managing land records, handling ownership requests, and maintaining land-related information.

The system includes three dedicated panels:

- **Citizen:** Register, explore land records, submit ownership requests, and track applications.
- **Officer:** Manage land records and process citizen requests.
- **Admin:** Manage officers and oversee the platform.

## Tech Stack

- **Frontend:** React.js, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Authentication:** JWT, bcrypt
- **Tools:** Git, GitHub, npm

## Project Structure

```text
LandRecordManagement/
├── frontend/
├── backend/
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/ArpitaPanchal07/arpita-project-archives.git
```

### 2. Backend Setup

```bash
cd LandRecordManagement/backend
npm install
```

Create a `.env` file and configure your environment variables:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm start
```

### 3. Frontend Setup

Open another terminal:

```bash
cd LandRecordManagement/frontend
npm install
npm run dev
```

## Author

**Arpita Panchal**

GitHub: [@ArpitaPanchal07](https://github.com/ArpitaPanchal07)