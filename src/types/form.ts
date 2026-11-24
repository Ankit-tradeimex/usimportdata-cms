export type FormState = {
  ok?: boolean;
  message?: string; // a general message shown next to the Save button
  fieldErrors?: Record<string, string>; // field name -> error text
};
