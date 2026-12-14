# Smart-Spay-Neuter-Dispatcher
The live hosted URL: https://smart-spay-neuter-dispatcher.uw.r.appspot.com/ 

Prerequisites:
- Python 3.11+
- Node.js
- npm
- gCloud authenticated with Google Cloud Datastore
- Google OAuth 2.0 client credentials configured with the redirect URI to 'http://127.0.0.1:8001/authorize'

Enviornment Variables:
- Fill in values in .env.example in the root directory
- Create a .env file in the frontend with VITE_API_URL=http://localhost:8001


To run locally:

Start up the frontend:
1. cd into the frontend
2. type "npm install"
3. type "npm run dev"

Start up the backend:
1. Install dependencies with pip install -r requirements.txt
2. cd into the home directory folder and type "python main.py"
