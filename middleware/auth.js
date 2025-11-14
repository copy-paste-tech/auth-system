import User from "../model/user.model.js";
import { verifyAccessToken } from "../utils/token.utils.js";

export const authenticate = (req, res, next) => {
  try {
    const accessToken = req.cookies.accessToken;
    console.log(accessToken);
    if (!accessToken) {
      res.status(401).json({
        message: "unauthorized",
        status: false,
      });
    }
    const payload = verifyAccessToken(accessToken);

    if (!payload) {
      res.status(401).json({
        message: "unauthorized",
        status: false,
      });
    }

    req.user = {
      id: payload?.userId,
      email: payload?.email,
    };
    next();
  } catch (e) {
    console.log(e);
    res.status(500).json({
      message: "unauthorized",
      status: false,
    });
  }
};

export const authorized = async (req, res, next) => {
  try {
    console.log(req.user);
    if (!req.user) {
      res.status(403).json({
        message: "Forbidden",
        status: false,
      });
    }
    const { id, email } = req.user;
    if (!id) {
      res.status(403).json({
        message: "Forbidden",
        status: false,
      });
    }

    const user = await User.findById(id);
    if (!user || !user.role || user.role !== "Admin") {
      res.status(403).json({
        message: "Forbidden",
        status: false,
      });
    }
    next();
  } catch (e) {
    console.log(e);
    res.status(500).json({
      message: "unauthorized",
      status: false,
    });
  }
};
