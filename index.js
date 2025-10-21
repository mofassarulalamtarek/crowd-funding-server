const express = require('express');
const cors = require('cors');
const app = express();
require('dotenv').config()
const port = process.env.port || 5000;
const admin = require("firebase-admin");
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const campaigns = require('./campaigns.json');
const serviceAccount = require('./crowdfunding-firebase-adminsdk.json')
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send(`Hello World! from port ${port} get ready`);
});

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

//const uri = "mongodb://localhost:27017";
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.acg4kiv.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect before using the client
    await client.connect();
    console.log("MongoDB Connected Successfully");

    // Get the database and collection
    const database = client.db("crowdfundingDB");
    const usersCollection = database.collection("users");
    const campaignCollection = database.collection("campaigns");
    // const manualinserteddata = await campaignCollection.insertMany(campaigns);

    // const manualinserteddata = await database.collection('campaigns').insertMany(campaigns);
    // console.log(`${manualinserteddata.insertedCount} campaigns added`)

    app.get('/campaigns', async (req, res) => {
      const campaign = await campaignCollection.find().toArray()
      res.send(campaign);
    })

    app.get('/campaigns/lmt', async (req, res) => {
      try {
        const campaign = await campaignCollection.find().limit(6).toArray();
        res.send(campaign);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Error fetching campaigns' });
      }
    });


    app.post('/campaigns', async (req, res) => {
      const campaign = req.body;
      const result = await campaignCollection.insertOne(campaign);
      res.send(result);
    })

    app.get('/campaigns/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) }
      const campaign = await campaignCollection.findOne(query)
      res.send(campaign);
    })

    // Get campaigns by username functional
    app.get('/campaigns/user/:username', async (req, res) => {
      try {
        const username = req.params.username; 

        if (!username) {
          return res.status(400).send({ message: 'Username is required' });
        }

        const campaigns = await campaignCollection.find({ username }).toArray();


        res.send(campaigns);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Server error' });
      }
    });





    // Define your route *after* connecting
    app.post("/users", async (req, res) => {
      try {
        const user = req.body;
        console.log("Received user:", user);
        const result = await usersCollection.insertOne(user);
        res.send(result);
      } catch (err) {
        console.error(" Insert Error:", err);
        res.status(500).json({ message: "Internal Server Error" });
      }
    });

    app.patch('/users', async (req, res) => {
      const email = req.params.email;
      const filter = { email }
      const updateDoc = {
        $set: {
          lastSignInTime: req.params?.lastSignInTime
        }
      }
      const result = await usersCollection.updateOne(filter, updateDoc);
      res.send(result);
    })

    // fetch all 
    app.get('/users', async (req, res) => {
      const users = await usersCollection.find().toArray()
      res.send(users);
    })

    // fetch one 
    app.get('/users/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) }
      const user = await usersCollection.findOne(query)
      res.send(user);
    })


    // update 
    app.put('/users/:id', async (req, res) => {
      const id = req.params.id;
      const user = req.body;
      console.log(id, user);

      const filter = { _id: new ObjectId(id) }
      const options = { upsert: true }
      const updatedUser = {
        $set: {
          name: user.name,
          email: user.email
        },
      };
      const result = await usersCollection.updateOne(filter, updatedUser, options);
      res.send(result);
    })

    app.delete('/users/:id', async (req, res) => {
      const id = req.params.id;
      console.log(`deleted id ${id}`);
      const query = { _id: new ObjectId(id) };
      const result = await usersCollection.deleteOne(query);
      res.send(result);
    });

    // Start the server only after Mongo is ready
    app.listen(5000, () => console.log("Server running on port 5000"));
  } catch (err) {
    console.error("MongoDB Connection Error:", err);
  }
}

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
run().catch(console.dir);
