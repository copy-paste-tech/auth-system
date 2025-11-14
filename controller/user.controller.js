import User from "../model/user.model.js";
import { comparePassword, getPasswordHash } from "../utils/hash.utils.js";
import {
  getAccessToken,
  getCookiesPayload,
  getRefreshToken,
  verifyRefreshToken,
} from "../utils/token.utils.js";

const userRegister = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "name, email and password required!",
        status: false,
      });
    }

    const user = await User.findOne({ email });
    if (user) {
      return res.status(409).json({
        message: "user already exist",
      });
    }

    const passwordHash = await getPasswordHash(password);
    const newUser = await User.create({
      name,
      email,
      password: passwordHash,
    });
    const payload = {
      userId: newUser._id,
      email: newUser.email,
    };
    const accessToken = getAccessToken(payload);
    const refreshToken = getRefreshToken({ userId: newUser._id });
    const createCookies = getCookiesPayload();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await User.findByIdAndUpdate(newUser._id, {
      $push: {
        refreshToken: {
          token: refreshToken,
          expiresAt,
        },
      },
    });

    res.cookie("accessToken", accessToken, createCookies);
    res.cookie("refreshToken", refreshToken, createCookies);

    res.status(201).json({
      message: "user register successfully",
      status: true,
      status_code: 201,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};
const userLogin = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      message: "Email or Password is missing",
      status: false,
    });
  }
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({
      message: "User is not there",
      status: false,
    });
  }

  const isPasswordMatch = await comparePassword(password, user?.password);
  if (!isPasswordMatch) {
    res.status(401).json({
      message: "invalid credentials",
      status: false,
    });
  }

  const payload = {
    userId: user._id,
    email: user.email,
  };
  const accessToken = getAccessToken(payload);
  const refreshToken = getRefreshToken({ userId: user._id });
  const createCookies = getCookiesPayload();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await User.findByIdAndUpdate(user._id, {
    $push: {
      refreshToken: {
        token: refreshToken,
        expiresAt,
      },
    },
  });

  res.cookie("accessToken", accessToken, createCookies);
  res.cookie("refreshToken", refreshToken, createCookies);

  res.status(201).json({
    message: "user Login Successfully",
    status: true,
    status_code: 201,
    data: user,
  });

  try {
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    const isValidToken = verifyRefreshToken(refreshToken);
    if (!isValidToken) {
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }
    const userId = isValidToken?.userId;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    const getRefreshToken = user?.refreshToken?.find(
      (t) => t?.token === refreshToken
    );

    if (!getRefreshToken) {
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    if (new Date(getRefreshToken?.expiresAt) < new Date()) {
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    const payload = {
      userId: user._id,
      email: user.email,
    };
    const accessToken = getAccessToken(payload);
    const createCookies = getCookiesPayload();

    res.cookie("accessToken", accessToken, createCookies);
    res.status(201).json({
      message: "new access token generated",
      status: true,
      status_code: 201,
    });
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const logoutUser = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    console.log(refreshToken);
    if (!refreshToken) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");

      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    const isValidToken = verifyRefreshToken(refreshToken);
    if (!isValidToken) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");

      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }
    const userId = isValidToken?.userId;
    let user = await User.findById(userId);

    if (!user) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    const getRefreshToken = user?.refreshToken?.find(
      (t) => t?.token === refreshToken
    );

    if (!getRefreshToken) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    user.refreshToken = user.refreshToken?.filter(
      (t) => t?.token !== refreshToken
    );
    await user.save();
    res.clearCookie("refreshToken");
    res.clearCookie("accessToken");

    res.status(200).json({
      message: "logout user",
      status: true,
      status_code: 200,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const logoutAllUser = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");

      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    const isValidToken = verifyRefreshToken(refreshToken);
    if (!isValidToken) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");

      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }
    const userId = isValidToken?.userId;
    let user = await User.findById(userId);

    if (!user) {
      res.clearCookie("refreshToken");
      res.clearCookie("accessToken");
      return res.status(401).json({
        message: "please login again",
        status: false,
      });
    }

    user.refreshToken = [];
    await user.save();
    res.clearCookie("refreshToken");
    res.clearCookie("accessToken");

    res.status(200).json({
      message: "logout from all device",
      status: true,
      status_code: 200,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const publicRoute = (req, res) => {
  try {
    res.status(200).json({
      message: "list of products",
      status: true,
      data: [
        {
          id: 1,
          name: "Laptop",
        },
        {
          id: 2,
          name: "Mobile",
        },
      ],
    });
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const protectedRoute = (req, res) => {
  try {
    res.status(200).json({
      message: "protected route is working",
      status: true,
      data: [
        {
          name: "laptop",
          price: 89999,
        },
        {
          name: "mobile",
          price: 50000,
        },
      ],
    });
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const protectedRouteAdmin = (req, res) => {
  try {
    res.status(200).json({
      message: "list of all users",
      status: true,
      data: [
        {
          name: "vishal",
        },
        {
          name: "Mohan",
        },
        {
          name: "Sohan",
        },
      ],
    });
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

export {
  userRegister,
  userLogin,
  refreshToken,
  logoutUser,
  publicRoute,
  protectedRoute,
  logoutAllUser,
  protectedRouteAdmin,
};
