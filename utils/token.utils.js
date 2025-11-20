import jwt from "jsonwebtoken";

export const getAccessToken = (payload) => {
  return jwt.sign(payload, process.env.ACCESS_SECRET_KEY, {
    expiresIn: process.env.ACCESS_TOKEN_TIME,
  });
};
export const getRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.REFRESH_SECRET_KEY, {
    expiresIn: process.env.REFRESH_TOKEN_TIME,
  });
};
export const getResetToken = (payload) => {
  return jwt.sign(payload, process.env.RESET_SECRET_KEY, {
    expiresIn: process.env.RESET_TOKEN_TIME,
  });
};
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.REFRESH_SECRET_KEY);
};
export const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.ACCESS_SECRET_KEY);
};
export const verifyResetToken = (token) => {
  return jwt.verify(token, process.env.RESET_SECRET_KEY);
};

export const getCookiesPayload = () => {
  const payload = {
    httpOnly: true,
    secure: false, //in production it will be true
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * parseInt(process.env.MAX_AGE),
  };
  return payload;
};
