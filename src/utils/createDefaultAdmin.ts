import { User } from "../features/user/models/user/user.model";

export const createDefaultAdmin = async () => {
  try {
    const adminEmail = "admin.mexxiss@yopmail.com";

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log("✔ Default admin already exists");
      return;
    }

    // Create default admin (password will be hashed by userSchema pre-save hook)
    const admin = await User.create({
      name: "Super Admin",
      email: adminEmail,
      password: "Admin@123#",
      status: "active",
      role: "admin",
      isEmailVerified: true,
      isVerified: true
    });

    console.log("🎉 Default admin created:", admin.email);
  } catch (error) {
    console.error("❌ Failed to create default admin:", error);
  }
};
