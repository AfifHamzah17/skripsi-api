// src/models/User.js
const bcrypt = require("bcryptjs");
const { 
  createDocument, 
  getDocumentById, 
  queryDocuments, 
  updateDocument, 
  deleteDocument 
} = require("../utils/firestore");

class User {
  constructor() {
    this.collectionName = "users";
  }

  // Create user
  async create(data) {
    try {
      console.log("Creating new user:", data);
      
      const { password, ...userData } = data;
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const user = await createDocument(this.collectionName, {
        password: hashedPassword,
        ...userData
      });
      
      // Hapus password dari response
      const { password: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    } catch (error) {
      console.error("Error creating user:", error);
      throw error;
    }
  }

  // Find user by email
  async findByEmail(email) {
    try {
      console.log("Finding user by email:", email);
      
      const users = await queryDocuments(this.collectionName, [
        { field: "email", operator: "==", value: email }
      ]);
      
      if (users.length === 0) {
        console.log("User not found with email:", email);
        return null;
      }
      
      console.log("User found:", users[0]);
      return users[0];
    } catch (error) {
      console.error("Error finding user by email:", error);
      throw error;
    }
  }

  // Find user by ID
  async findById(id) {
    try {
      console.log("Finding user by ID:", id);
      const user = await getDocumentById(this.collectionName, id);
      return user;
    } catch (error) {
      console.error("Error finding user by ID:", error);
      throw error;
    }
  }

  // Find users by role
  async findByRole(role) {
    try {
      console.log("Finding users by role:", role);
      
      const users = await queryDocuments(this.collectionName, [
        { field: "role", operator: "==", value: role }
      ]);
      
      console.log(`Found ${users.length} users with role ${role}`);
      return users;
    } catch (error) {
      console.error("Error finding users by role:", error);
      throw error;
    }
  }

  // Find teacher by subject (mapel)
  async findTeacherBySubject(mapel) {
    try {
      console.log("Finding teacher by subject:", mapel);
      
      const teachers = await queryDocuments(this.collectionName, [
        { field: "role", operator: "==", value: "guru" },
        { field: "mapel", operator: "==", value: mapel }
      ]);
      
      if (teachers.length === 0) {
        console.log("Teacher not found with subject:", mapel);
        return null;
      }
      
      console.log("Teacher found:", teachers[0]);
      return teachers[0];
    } catch (error) {
      console.error("Error finding teacher by subject:", error);
      throw error;
    }
  }

  // Update user
  async update(id, data) {
    try {
      console.log("Updating user:", id, data);
      
      if (data.password) {
        data.password = await bcrypt.hash(data.password, 10);
      }
      
      const updatedUser = await updateDocument(this.collectionName, id, data);
      return updatedUser;
    } catch (error) {
      console.error("Error updating user:", error);
      throw error;
    }
  }

  // Delete user
  async delete(id) {
    try {
      console.log("Deleting user:", id);
      await deleteDocument(this.collectionName, id);
      return true;
    } catch (error) {
      console.error("Error deleting user:", error);
      throw error;
    }
  }
}

module.exports = User;