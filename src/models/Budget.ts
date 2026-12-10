import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBudgetDocument extends Document {
  userId: mongoose.Types.ObjectId;
  category: string;
  subCategory?: string;
  monthlyLimit: number;
  createdAt: Date;
  updatedAt: Date;
}

const BudgetSchema = new Schema<IBudgetDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
    },
    subCategory: {
      type: String,
      trim: true,
      maxlength: [120, 'Miscellaneous details cannot exceed 120 characters'],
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

BudgetSchema.index({ userId: 1, category: 1 }, { unique: true });

const Budget: Model<IBudgetDocument> =
  mongoose.models.Budget || mongoose.model<IBudgetDocument>('Budget', BudgetSchema);

export default Budget;
