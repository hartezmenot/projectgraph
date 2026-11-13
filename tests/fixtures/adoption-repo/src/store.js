// Fixture source for adoption tests. Never executed by ProjectGraph tests.
const fs = require('fs');
const path = require('path');
const os = require('os');

const FILE = path.join(os.homedir(), '.notes.json');
const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : []);
const save = (notes) => fs.writeFileSync(FILE, JSON.stringify(notes, null, 2));

exports.all = load;
exports.add = (text) => {
  const notes = load();
  notes.push({ id: notes.length ? notes[notes.length - 1].id + 1 : 1, text });
  save(notes);
};
exports.remove = (id) => save(load().filter((n) => n.id !== id));
