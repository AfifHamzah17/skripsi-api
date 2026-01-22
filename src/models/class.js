class Class {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this.createdAt = new Date().toISOString();
  }
}

module.exports = Class;