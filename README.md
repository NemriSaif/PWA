# JninaTech

A web app for companies that run work sites. Managers see who works where today, with which vehicles and at what cost. Suppliers and workers have their own dashboards. The main lists stay readable without an internet connection.

![Daily assignments with costs per work site](docs/assignments.webp)

## Who sees what

| Role | Pages |
| --- | --- |
| Manager | Work sites, employees, vehicles, fuel costs, daily assignments, suppliers, stock and orders |
| Supplier | Their own stock and the orders they receive |
| Worker | Their own work sites and assignments, read only |

## Without internet

![A supplier's change waits until the connection is back](docs/stock-offline.webp)

- The main lists are stored in the browser (IndexedDB), so they stay readable.
- A change made offline waits in a queue. When the connection is back, the app sends the queue in the order the changes were made, for the user who made them.
- Signing out removes the stored lists from the device. Waiting changes stay until their owner signs in again.
- The manager's list of suppliers is the exception. Changing it needs a connection.

## Run it

You need Node.js 20 and MongoDB on `localhost:27017`.

```bash
git clone https://github.com/NemriSaif/PWA.git
cd PWA/BEnestjs-main
npm install
npm run start:dev
```

The API answers on http://localhost:3001. Start the web app in a second terminal:

```bash
cd PWA/FEnextjs-main
npm install
npm run dev
```

Open http://localhost:3000/signup and create a manager account.

The offline pages need the production build: `npm run build`, then `npm start`.

The API reads its settings from environment variables. [BEnestjs-main/.env.example](BEnestjs-main/.env.example) lists them: the database address, the token secret, the mail account for password resets and the address of the web app. The web app finds the API through `NEXT_PUBLIC_API_URL`, or on http://localhost:3001 without it.

## Before you put it online

- Set your own `JWT_SECRET`. Without it, the API uses a default that everyone can read here.
- Everyone can sign up with any role. Add an invitation or an approval first.

## Tests

```bash
cd BEnestjs-main
npm test
```

## Built with

Next.js 12, TypeScript, NextUI and next-pwa for the web app. NestJS 11, MongoDB and JSON Web Tokens for the API. The layout started from the [NextUI dashboard sample](https://github.com/chris-trapstar/nextui-dashboard).

Notes from the development are in [docs/notes](docs/notes).
