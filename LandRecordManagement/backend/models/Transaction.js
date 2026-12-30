import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  landId: String,
  buyer: String,
  seller: String,
});

export default mongoose.model("Transaction", transactionSchema);