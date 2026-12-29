import { z } from "zod";

// Villa forms arrive as multipart form data, where every value is text.

// z.coerce.boolean() treats the text "false" as true, so read it explicitly.
const formBoolean = z.preprocess(
    (value) => (value === "true" ? true : value === "false" ? false : value),
    z.boolean()
);

// A field sent once arrives as a single string rather than a list, and an
// empty string means "no items".
const formStringList = z.preprocess(
    (value) => (typeof value === "string" ? [value] : value),
    z.array(z.string()).transform((items) => items.filter((item) => item.trim() !== ""))
);

// No defaults here: zod applies them even after .partial(), which would make a
// partial update reset every field that was left out.
export const VillaFieldsSchema = z.object({
    name:              z.string().min(1, "Name is required"),
    location:          z.string().min(1, "Location is required"),
    address:           z.string().min(1, "Address is required"),
    price:             z.coerce.number().positive("Price must be positive"),
    guests:            z.coerce.number().int().positive("Guests must be a positive integer"),
    rooms:             z.coerce.number().int().positive("Rooms must be a positive integer"),
    baths:             z.coerce.number().int().positive("Baths must be a positive integer"),
    tag:               z.enum(["popular", "new", "immediate"]),
    type:              z.string().min(1, "Type is required"),
    amenities:         formStringList,
    breakfastIncluded: formBoolean,
    dinnerIncluded:    formBoolean,
    description:       z.string().min(1, "Description is required"),
    houseRules:        formStringList,
    isActive:          formBoolean,
    // img / additionalImages are set from uploaded files in the controller,
    // not from the request body — so they're not part of the create/update DTO input.
});

export const VillaSchema = VillaFieldsSchema.extend({
    tag:               VillaFieldsSchema.shape.tag.default("new"),
    amenities:         formStringList.default([]),
    breakfastIncluded: formBoolean.default(false),
    dinnerIncluded:    formBoolean.default(false),
    houseRules:        formStringList.default([]),
    isActive:          formBoolean.default(true),
});

export type VillaType = z.infer<typeof VillaSchema>;