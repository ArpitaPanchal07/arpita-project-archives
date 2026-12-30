// import mongoose from "mongoose";

// const userSchema = new mongoose.Schema({
//   name: {
//     type: String,
//     required: true,
//     trim: true
//   },

//   email: {
//     type: String,
//     required: true,
//     unique: true,
//     lowercase: true,
//     trim: true
//   },

//   password: {
//     type: String,
//     required: true
//   },

//   role: {
//     type: String,
//     enum: ["citizen", "officer", "admin"],
//     default: "citizen"
//   },

//   fullName: {
//     type: String,
//     trim: true,
//     default: ""
//   },

//   address: {
//     type: String,
//     trim: true,
//     default: ""
//   },

//   contactNo: {
//     type: String,
//     trim: true,
//     default: "",
//     validate: {
//       validator: function (v) {
//         return v === "" || /^[0-9]{10}$/.test(v);
//       },
//       message: "Contact number must be 10 digits"
//     }
//   },

//   city: {
//     type: String,
//     trim: true,
//     default: ""
//   },

//   state: {
//     type: String,
//     trim: true,
//     default: ""
//   },

//   pincode: {
//     type: String,
//     trim: true,
//     default: "",
//     validate: {
//       validator: function (v) {
//         return v === "" || /^[0-9]{6}$/.test(v);
//       },
//       message: "Pincode must be 6 digits"
//     }
//   },

//   // 🔥 NEW ADD (DELETE NAHI KIYA KUCH)
//   favourites: [
//     {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Land"
//     }
//   ],

//   // 🔐 OTP FIELDS FOR FORGOT PASSWORD
//   resetOtp: {
//     type: String,
//     default: ""
//   },

//   resetOtpExpiry: {
//     type: Number,
//     default: null
//   }

// }, { timestamps: true });

// export default mongoose.model("User", userSchema);



import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    enum: ["citizen", "officer", "admin"],
    default: "citizen"
  },

  fullName: {
    type: String,
    trim: true,
    default: ""
  },

  address: {
    type: String,
    trim: true,
    default: ""
  },

  contactNo: {
    type: String,
    trim: true,
    default: "",
    validate: {
      validator: function (v) {
        return v === "" || /^[0-9]{10}$/.test(v);
      },
      message: "Contact number must be 10 digits"
    }
  },

  city: {
    type: String,
    trim: true,
    default: ""
  },

  state: {
    type: String,
    trim: true,
    default: ""
  },

  pincode: {
    type: String,
    trim: true,
    default: "",
    validate: {
      validator: function (v) {
        return v === "" || /^[0-9]{6}$/.test(v);
      },
      message: "Pincode must be 6 digits"
    }
  },

  favourites: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Land"
    }
  ],

  // ✅ NEW: Permanently store which notification IDs this user has read
  // Works for ALL roles: citizen, officer, admin
  readNotifications: {
    type: [String],
    default: []
  },

  // 🔐 OTP FIELDS FOR FORGOT PASSWORD
  resetOtp: {
    type: String,
    default: ""
  },

  resetOtpExpiry: {
    type: Number,
    default: null
  }

}, { timestamps: true });

export default mongoose.model("User", userSchema);