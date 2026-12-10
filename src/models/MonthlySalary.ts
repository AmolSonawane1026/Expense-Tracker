import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMonthlySalaryDocument extends Document {
  userId: mongoose.Types.ObjectId;
  cycleKey: string; // e.g. "2026-12"
  inHandSalary: number;
  applyToUpcoming?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MonthlySalarySchema = new Schema<IMonthlySalaryDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cycleKey: {
      type: String,
      required: [true, 'Cycle key is required'],
      trim: true,
      match: [/^\d{4}-\d{2}$/, 'Cycle key must be in YYYY-MM format'],
    },
    inHandSalary: {
      type: Number,
      required: [true, 'In-hand salary is required'],
      min: [0, 'In-hand salary cannot be negative'],
    },
    applyToUpcoming: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

MonthlySalarySchema.index({ userId: 1, cycleKey: 1 }, { unique: true });

const MonthlySalary: Model<IMonthlySalaryDocument> =
  mongoose.models.MonthlySalary ||
  mongoose.model<IMonthlySalaryDocument>('MonthlySalary', MonthlySalarySchema);

export default MonthlySalary;

