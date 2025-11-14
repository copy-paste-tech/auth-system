import bcrypt from "bcrypt";
export const getPasswordHash = async (password) => {
  return await bcrypt.hash(password, parseInt(process.env.SALT_ROUND));
};
export const comparePassword = async (password, hashPassword) => {
  return await bcrypt.compare(password, hashPassword);
};
