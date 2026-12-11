# ConnectSphere · Social Justice Hackathon

ConnectSphere is a social platform for sharing posts and carrying on conversations. I handled research, design, frontend, and backend at the hackathon.

[Open the static demo](https://ezekielsiniishaya.github.io/SJ_Hackathon/). It uses sample data and runs without a server.

## What’s in the app

The project includes account flows, posts, and comments. The server uses Node.js, Express, and MongoDB. The main branch contains the server and web interface, and the static demo is published from the `gh-pages` branch.

## Run locally with a server

Use Node.js and a MongoDB instance of your own. Run `npm ci`, then make a local `.env` from `.env.example` and provide `MONGO_URI`, `JWT_SECRET`, and `PORT`. Run `npm start` and open the port you configured.

- `server.js` is the entry point.
- `routes/` and `models/` contain the Express endpoints and MongoDB models.
- `views/` and `public/` contain the interface and static assets.
