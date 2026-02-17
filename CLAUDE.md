# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install all dependencies (root, client, and server)
npm run install-all

# Run both client and server together (development)
npm run dev

# Run only the React client (port 3000)
npm run client

# Run only the Express server (port 5000)
npm run server

# Run client tests
cd client && npm test
```

## Architecture

This is a full-stack budget tracking application with a React frontend and Node.js/Express backend.

```
budget-app/
├── client/          # React frontend (Create React App)
│   └── src/
│       ├── App.js   # Main component with transaction logic
│       └── components/
├── server/          # Express backend
│   └── src/
│       ├── index.js       # Server entry point
│       └── routes/
│           └── transactions.js  # Transaction CRUD endpoints
```

**API Endpoints:**
- `GET /api/transactions` - List all transactions
- `POST /api/transactions` - Create transaction (body: {description, amount, type})
- `DELETE /api/transactions/:id` - Delete transaction

**Data Flow:** React client proxies API requests to Express server (configured via `proxy` in client/package.json). Server currently uses in-memory storage.
