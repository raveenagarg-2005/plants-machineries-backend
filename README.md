````markdown:c:\Users\lenovo\Documents\GitHub\Plants_Machineries_Backend\README.md
# Plants & Machineries Backend

A Node.js backend application for managing plants and machinery listings, auctions, and user interactions.

## 🚀 Project Overview

This is a TypeScript-based Node.js backend application that provides APIs for managing machinery listings, auctions, user interactions, and more. The project uses MongoDB as its database and implements various features including user authentication, bidding system, FAQ management, and comment system.

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Email Templates**: HTML Templates

## 📦 Key Features

1. **User Authentication System**
   - Session management
   - Refresh token mechanism
   - Device info tracking

2. **Machinery Management**
   - Listing creation and management
   - Media validation
   - Category-based organization

3. **Bidding System**
   - Real-time bid management
   - Auction tracking
   - Bid validation

4. **FAQ System**
   - Separate FAQs for buyers and sellers
   - Category-wise FAQ organization
   - Admin management interface

5. **Comment System**
   - Nested comments support
   - Comment tree building
   - User interaction tracking

6. **Category Management**
   - Hierarchical category structure
   - Sub-category support
   - Image support for categories

## 🗄️ Project Structure

```plaintext
src/
├── config/
│   ├── database.ts     # Database configuration
│   └── env.ts         # Environment configuration
├── controllers/
│   ├── admin/         # Admin-specific controllers
│   └── common/        # Common controllers
├── middlewares/
│   ├── authMiddleware.ts
│   └── validate.ts
├── models/
│   ├── bid.model.ts
│   ├── category.model.ts
│   ├── comment.model.ts
│   ├── faq.model.ts
│   └── session.model.ts
├── routes/
│   ├── admin/
│   └── common/
├── services/
│   └── faq.service.ts
├── utils/
│   ├── validations/   # Validation schemas
│   └── buildCommentTree.ts
└── public/
    └── email_templates/
````

## 🔧 Environment Variables

The application uses the following environment variables:

```env
PORT=8000
MONGODB_URI=mongodb://localhost:27017/plants-machine
NODE_ENV=development
```

## 🚀 Getting Started

1. **Clone the repository**

```bash
git clone <repository-url>
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

   - Create a `.env` file in the root directory
   - Add the required environment variables

4. **Start the development server**

```bash
npm run dev
```

## 📝 API Documentation

### FAQ Endpoints

- `GET /api/faq/list` - Get list of FAQs
- `POST /api/admin/faq` - Create new FAQ (Admin only)
- `GET /api/admin/faq/list` - Get FAQs with pagination (Admin only)

### Bid Endpoints

- Bid-related endpoints with validation
- Support for auction management

### Comment Endpoints

- Support for nested comments
- Comment tree structure
- User interaction tracking

## 🔒 Validation

The application uses Joi for request validation with schemas for:

- Classified Details
- Machinery Media
- Inquiries
- Bids
- Comments
- FAQs

## 👥 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

```

```
