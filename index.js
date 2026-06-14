// Monkey-patch library exceptions to fix upstream bugs in `@jworkman-fs/asl` package
const contactException = require("@jworkman-fs/asl/src/Exception/contact.js");
const pagerException = require("@jworkman-fs/asl/src/Exception/pager.js");
const indexException = require("@jworkman-fs/asl/src/Exception/index.js");

if (!contactException.DuplicateContactError) {
  contactException.DuplicateContactError = contactException.DuplicateContactResourceError;
}

if (!pagerException.PagerLimitExceededError) {
  class PagerLimitExceededError extends pagerException.PagerError {
    constructor(message) {
      super(400, message);
      this.name = "PagerLimitExceededError";
    }
  }
  pagerException.PagerLimitExceededError = PagerLimitExceededError;
}

// Inject into index exception exports
indexException.DuplicateContactError = contactException.DuplicateContactResourceError;
indexException.PagerLimitExceededError = pagerException.PagerLimitExceededError;

const express = require('express');
const { 
  ContactModel,
  Pager,
  sortContacts,
  filterContacts,
  validateContactData
} = require("@jworkman-fs/asl");

const app = express();
const port = 8080;

// Middleware to parse JSON and URL-encoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS middleware to allow requests from Swagger UI and other external origins
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, X-Filter-By, X-Filter-Operator, X-Filter-Value');
  res.set('Access-Control-Expose-Headers', 'Location, X-Page-Total, X-Results-Total, X-Page-Next, X-Page-Prev');
  res.set('Content-Security-Policy', "default-src 'self' http: https: data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src 'self' http: https: ws: wss:;");

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

// Route to handle Chrome DevTools integration check cleanly
app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.json({});
});

// Helper function to handle response redirects with 303 status code
function redirect303(res, url) {
  res.set('Location', url);
  res.status(303).end();
}

// Centered error handler to map library errors to HTTP status codes
function handleError(e, res) {
  const errorNames400 = [
    'InvalidContactFieldError',
    'InvalidContactSchemaError',
    'BlankContactFieldError',
    'DuplicateContactResourceError',
    'DuplicateContactError',
    'InvalidEnumError',
    'InvalidOperatorError',
    'PagerLimitExceededError'
  ];

  if (errorNames400.includes(e.name) || errorNames400.includes(e.constructor?.name)) {
    return res.status(400).json({ message: e.message });
  }

  if (e.name === 'ContactNotFoundError' || e.constructor?.name === 'ContactNotFoundError') {
    return res.status(404).json({ message: e.message });
  }

  if (e.name === 'PagerOutOfRangeError' || e.constructor?.name === 'PagerOutOfRangeError') {
    return res.status(416).json({ message: e.message });
  }

  const status = e.statusCode || 500;
  return res.status(status).json({ message: e.message || 'An internal server error occurred.' });
}

// Router to support both /contacts and /v1/contacts
const router = express.Router();

// GET /contacts - List of contacts with filtering, sorting, and pagination
router.get('/contacts', (req, res) => {
  // Extract query parameters
  const { sort, direction, page, limit, size } = req.query;
  
  // Extract custom headers for filtering
  const filterBy = req.get('X-Filter-By');
  const filterOperator = req.get('X-Filter-Operator');
  const filterValue = req.get('X-Filter-Value');

  // Validate filter headers if any are present
  const hasFilter = filterBy || filterOperator || filterValue !== undefined;
  if (hasFilter) {
    if (!filterBy || !filterOperator || filterValue === undefined) {
      return res.status(400).json({ message: "All filtering headers (X-Filter-By, X-Filter-Operator, X-Filter-Value) must be specified." });
    }
    if (!['fname', 'lname', 'email', 'birthday'].includes(filterBy)) {
      return res.status(400).json({ message: `"${filterBy}" is not a valid filter field.` });
    }
    if (!['eq', 'gt', 'gte', 'lt', 'lte'].includes(filterOperator)) {
      return res.status(400).json({ message: `"${filterOperator}" is not a valid filter operator.` });
    }
  }

  // Validate sort parameters if provided
  if (sort && !['fname', 'lname', 'email', 'birthday'].includes(sort)) {
    return res.status(400).json({ message: `"${sort}" is not a valid sort field.` });
  }
  if (direction && !['asc', 'desc'].includes(direction)) {
    return res.status(400).json({ message: `"${direction}" is not a valid sort direction.` });
  }


  // Validate pagination parameters
  const paginationLimit = limit || size;
  if (page !== undefined && (isNaN(page) || Number(page) <= 0 || !Number.isInteger(Number(page)))) {
    return res.status(400).json({ message: "Invalid page parameter." });
  }
  if (paginationLimit !== undefined && (isNaN(paginationLimit) || Number(paginationLimit) <= 0 || !Number.isInteger(Number(paginationLimit)))) {
    return res.status(400).json({ message: "Invalid limit parameter." });
  }

  try {
    let dataset = [...ContactModel.index()]; // Clone array to avoid modifying in-place

    // 1. Apply Filtering
    if (filterBy && filterOperator && filterValue !== undefined) {
      try {
        dataset = filterContacts(filterBy, filterOperator, filterValue, dataset);
      } catch (e) {
        if (e.name === 'NoContactsFoundError') {
          // If no contacts match, return 200 with an empty array and correct total headers
          res.set("X-Page-Total", "0");
          res.set("X-Results-Total", "0");
          res.set("X-Page-Next", "1");
          res.set("X-Page-Prev", "1");
          return res.json([]);
        } else {
          throw e;
        }
      }
    }

    // 2. Apply Sorting
    if (sort) {
      dataset = sortContacts(dataset, sort, direction || 'asc');
    }

    // 3. Apply Pagination
    const pagerPage = page !== undefined ? Number(page) : 1;
    const pagerLimit = paginationLimit !== undefined ? Number(paginationLimit) : 10;

    const pager = new Pager(dataset, pagerPage, pagerLimit);

    // Set response headers
    res.set("X-Page-Total", String(pager.total));
    res.set("X-Results-Total", String(pager.total));
    res.set("X-Page-Next", String(pager.next()));
    res.set("X-Page-Prev", String(pager.prev()));

    return res.json(pager.results());
  } catch (e) {
    return handleError(e, res);
  }
});

// POST /contacts - Create a new contact
router.post('/contacts', (req, res) => {
  const allowedFields = ['fname', 'lname', 'email', 'phone', 'birthday'];
  const receivedFields = Object.keys(req.body || {});
  const hasExtra = receivedFields.some(f => !allowedFields.includes(f));
  if (hasExtra) {
    return res.status(400).json({ message: "Invalid contact fields." });
  }

  try {
    const newContact = ContactModel.create(req.body);
    return redirect303(res, `${req.baseUrl}/contacts/${newContact.id}`);
  } catch (e) {
    return handleError(e, res);
  }
});

// GET /contacts/:id - Show a specific contact by ID
router.get('/contacts/:id', (req, res) => {
  const idNum = Number(req.params.id);
  if (isNaN(idNum) || !Number.isInteger(idNum)) {
    return res.status(400).json({ message: "Invalid ID format: ID must be an integer." });
  }

  try {
    const contact = ContactModel.show(idNum);
    return res.json(contact);
  } catch (e) {
    return handleError(e, res);
  }
});

// PUT /contacts/:id - Update a specific contact by ID
router.put('/contacts/:id', (req, res) => {
  const idNum = Number(req.params.id);
  if (isNaN(idNum) || !Number.isInteger(idNum)) {
    return res.status(400).json({ message: "Invalid ID format: ID must be an integer." });
  }

  const allowedFields = ['id', 'fname', 'lname', 'email', 'phone', 'birthday'];
  const receivedFields = Object.keys(req.body || {});
  const hasExtra = receivedFields.some(f => !allowedFields.includes(f));
  if (hasExtra) {
    return res.status(400).json({ message: "Invalid contact fields." });
  }

  // Ensure body ID matches URL ID if provided
  if (req.body.id !== undefined) {
    req.body.id = Number(req.body.id);
    if (req.body.id !== idNum) {
      return res.status(400).json({ message: "ID in body does not match ID in path." });
    }
  }

  try {
    ContactModel.update(idNum, req.body);
    return redirect303(res, `${req.baseUrl}/contacts/${idNum}`);
  } catch (e) {
    return handleError(e, res);
  }
});

// DELETE /contacts/:id - Delete a specific contact by ID
router.delete('/contacts/:id', (req, res) => {
  const idNum = Number(req.params.id);
  if (isNaN(idNum) || !Number.isInteger(idNum)) {
    return res.status(400).json({ message: "Invalid ID format: ID must be an integer." });
  }

  try {
    ContactModel.remove(idNum);
    return redirect303(res, `${req.baseUrl}/contacts`);
  } catch (e) {
    return handleError(e, res);
  }
});

// Root handlers
app.get('/', (req, res) => {
  res.json({ message: "Welcome to the Contacts API. Access contacts at /v1/contacts" });
});

app.get('/v1', (req, res) => {
  res.json({ message: "Welcome to the Contacts API v1. Access contacts at /v1/contacts" });
});

// Register router under both /v1 and root /
app.use('/v1', router);
app.use('/', router);

// Start server on port 8080
const server = app.listen(port, () => {
  console.log(`Contacts API server is running on port ${port}`);
});

module.exports = server;
