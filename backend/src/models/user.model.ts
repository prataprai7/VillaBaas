import mongoose, { Schema, Document } from "mongoose";
import { UserType } from "../types/user.type";

export interface IUser extends UserType, Document {
    _id: mongoose.Types.ObjectId;
    resetPasswordToken?: string;
    resetPasswordExpires?: Date;
    /** The address this person showed to be theirs, by opening a link we sent to it. */
    confirmedEmail?: string;
    /** When this account could first see the villas the team linked to it. */
    hostSince?: Date;
    /** Logins from before this moment no longer count. */
    sessionsFrom?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const UserMongoSchema: Schema = new Schema<IUser>(
    {
        firstName:    { type: String, required: true },
        lastName:     { type: String, required: true },
        email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
        username:     { type: String, required: false, unique: true, sparse: true, trim: true },
        password:     { type: String, required: true },
        role:         { type: String, enum: ["admin", "user"], default: "user" },
        profileImage: { type: String, required: false },
        resetPasswordToken:   { type: String, required: false, select: false },
        resetPasswordExpires: { type: Date,   required: false, select: false },
        confirmedEmail: { type: String },
        hostSince:      { type: Date },
        sessionsFrom:   { type: Date },
    },
    { timestamps: true }
);

UserMongoSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    delete obj.confirmedEmail;
    delete obj.hostSince;
    delete obj.sessionsFrom;
    return obj;
};

export const UserModel = mongoose.model<IUser>("User", UserMongoSchema);
