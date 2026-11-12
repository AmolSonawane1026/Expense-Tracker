import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBudgetDocument extends Document {
  category: string;
  monthlyLimit: number;
  createdAt: Date;
  updatedAt: Date;
}

const BudgetSchema = new Schema<IBudgetDocument>(
  {
    category: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
    },
    monthlyLimit: {
      type: Number,
      required: [true, 'Monthly limit is required'],
      min: [1, 'Limit must be at least 1'],
    },
  },
  {
    timestamps: true,
  }
);

const Budget: Model<IBudgetDocument> =
  mongoose.models.Budget || mongoose.model<IBudgetDocument>('Budget', BudgetSchema);

export default Budget;

