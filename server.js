import knex from 'knex';
import express from 'express';
import 'dotenv/config'
import path from 'path';
import { fileURLToPath } from 'url';

//app and db settings
const app = express();
const port = 3004;
const db = knex({
  client: 'pg',
  connection: process.env.DB_CONNECTION_STRING,
});

app.use((req, res, next) => { console.log(req.path); next() })

//encode the post body's to json
app.use(express.json())

// Serve static files from client/dist
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '../client/dist');
app.use(express.static(distPath));

//to get the assignments basd on the filters
app.post('/api/assignments/postGet', (req, res) => {
  const filters = req.body;
  let query = db.select('*').from('student_dashboard.assignments');

  // Example: filter by title if provided
  if (filters.title !== '') {
    query = query.where('title', 'ilike', `%${filters.title}%`);
  }

  // Example: filter by done status if not 'all'
  if (filters.status && filters.status !== 'all') {
    query = query.where('done', filters.status === 'only-done');
  }

  // Example: sort by field if provided
  if (filters.sortBy) {
    query = query.orderBy(filters.sortBy, 'asc');
  } else {
    query = query.orderBy('dueDate', 'asc');
  }

  query
    .then(result => res.status(200).json(result))
    .catch(err => res.status(500).send(err));
});

//to enter a new assignment
app.post('/api/assignments/post', async (req, res) => {
  const body = req.body;
  console.log(body)
  const hebrewFetch = await fetch(`https://www.hebcal.com/converter?cfg=json&date=${body.dueDate}&g2h=1&strict=1`)
  const hebrewDueDate = await hebrewFetch.json()
  db('student_dashboard.assignments')
    .insert({
      title: body.title,
      dueDate: body.dueDate,
      grade: body.grade,
      hebrewDueDate: hebrewDueDate.hebrew
    })
    .returning('title')
    .then(array => { res.send(`assignment '${array[0].title}' addad`) })
    .catch(err => {
      console.error(err);
      res.status(500).send('Error inserting assignment');
    });
})

//to etid asdignment
app.put('/api/assignments/put', (req, res) => {
  const body = req.body;
  db('student_dashboard.assignments')
    .where({ id: body.id })
    .update({
      title: body.title,
      dueDate: body.dueDate,
      grade: body.grade,
      done: body.done,
      hebrewDueDate: body.hebrewDueDate
    })
    .returning('title')
    .then(updated => res.status(200).json(updated[0]))
    .catch(err => {
      res.status(500).send('Error updating assignment');
    });
})

//to delete assignment
app.delete('/api/assignments/delete', (req, res) => {
  const id = req.query.id;
  db('student_dashboard.assignments')
    .where({ id: id })
    .del()
    .then(() => res.status(200).send(`Assignment ${id} deleted`))
    .catch(err => res.status(500).send('Error deleting assignment'));
})


app.listen(port, () => console.log('listening'))