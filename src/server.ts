import express, { Request, Response } from "express";
import { z } from "zod";
import fs from "fs";
import path from "path";
const app = express();
app.use(express.json());
// ------------------------------------
// File Storage Helpers
// ------------------------------------
const contactsFile = path.join(__dirname, "../data/contacts.json");
const nextIdFile = path.join(__dirname, "../data/nextId.json");
function loadJson(filePath: string) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch {
    return null;
  }
}
function saveJson(filePath: string, data: any) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}
// Load data from files
let contacts = loadJson(contactsFile) || [];
let nextIdData = loadJson(nextIdFile) || { nextId: 1 };
// Auto-increment function
function getNextId(): number {
  const id = nextIdData.nextId;
  nextIdData.nextId += 1;
  saveJson(nextIdFile, nextIdData);
  return id;
}
// ------------------------------------
// Validation Schemas (Zod)
// ------------------------------------
const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(1, "Phone number is required"),
  email: z.string().email("Invalid email format").optional()
});
const updateSchema = contactSchema.partial().refine(
  data => Object.keys(data).length > 0,
  { message: "At least one field must be supplied for update" }
);
// ------------------------------------
// GET /contacts with Search + Sorting
// ------------------------------------
app.get("/contacts", (req: Request, res: Response) => {
  const { name, phone, email, sort } = req.query;
let results = contacts;
// -------- SEARCH --------
  if (name) {
    results = results.filter((c: { name: string; }) =>
      c.name.toLowerCase().includes((name as string).toLowerCase())
    );
  }
if (phone) {
    results = results.filter((c: { phone: string; }) =>
      c.phone.toLowerCase().includes((phone as string).toLowerCase())
    );
  }
if (email) {
    results = results.filter((c: { email: any; }) =>
      (c.email || "").toLowerCase().includes((email as string).toLowerCase())
    );
  }
// -------- SORTING --------
  if (sort) {
    const sortField = (sort as string).replace("-", "");
    const desc = (sort as string).startsWith("-");
results = results.sort((a: { [x: string]: any; }, b: { [x: string]: any; }) => {
      const valA = (a[sortField] || "").toString().toLowerCase();
      const valB = (b[sortField] || "").toString().toLowerCase();
if (valA < valB) return desc ? 1 : -1;
      if (valA > valB) return desc ? -1 : 1;
      return 0;
    });
  }
res.json(results);
});
// ------------------------------------
// GET ONE
// ------------------------------------
app.get("/contacts/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const contact = contacts.find((c: { id: number; }) => c.id === id);
if (!contact) return res.status(404).json({ message: "Contact not found" });
res.json(contact);
});
// ------------------------------------
// CREATE (Post)
// ------------------------------------
app.post("/contacts", (req: Request, res: Response) => {
  const validation = contactSchema.safeParse(req.body);
if (!validation.success) {
    return res.status(400).json({ errors: validation.error.errors });
  }
const newContact = {
    id: getNextId(),
    ...validation.data
  };
contacts.push(newContact);
  saveJson(contactsFile, contacts);
res.status(201).json(newContact);
});
// ------------------------------------
// UPDATE
// ------------------------------------
app.put("/contacts/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const validation = updateSchema.safeParse(req.body);
if (!validation.success) {
    return res.status(400).json({ errors: validation.error.errors });
  }
const index = contacts.findIndex((c: { id: number; }) => c.id === id);
  if (index === -1) return res.status(404).json({ message: "Contact not found" });
contacts[index] = { ...contacts[index], ...validation.data };
  saveJson(contactsFile, contacts);
res.json(contacts[index]);
});
// ------------------------------------
// DELETE
// ------------------------------------
app.delete("/contacts/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  contacts = contacts.filter((c: { id: number; }) => c.id !== id);
saveJson(contactsFile, contacts);
res.json({ message: "Contact deleted" });
});
// ------------------------------------
// Start Server
// ------------------------------------
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Contact API running at http://localhost:${PORT}`);
});
