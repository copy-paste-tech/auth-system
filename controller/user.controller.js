import OTP from "../model/otp.model.js";
import User from "../model/user.model.js";
import { sendEmail } from "../utils/email.utils.js";
import { comparePassword, getPasswordHash } from "../utils/hash.utils.js";
import { getOTP } from "../utils/helper.utils.js";
import {
  getAccessToken,
  getCookiesPayload,
  getRefreshToken,
  getResetToken,
  verifyRefreshToken,
  verifyResetToken,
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

const sendForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        message: "Email is missing",
        status: false,
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: "Invalid Email",
        status: false,
      });
    }

    const otp = getOTP();
    if (!otp) {
      return res.status(500).json({
        message: "something went wrong",
        status: false,
      });
    }
    await OTP.create({
      email,
      otp,
    });
    const otpText = `
Your OTP to reset password is ${otp}
This OTP is valid for 5 minutes.

If you did not request this, please ignore this email
`;
    const emailInfo = {
      from: "no-replay@edhio.com",
      to: "jebfriendly.brand@gmail.com",
      subject: "OTP FOR FORGOT PASSWORD",
      text: otpText,
    };
    await sendEmail(emailInfo);
    res.status(201).json({
      message: "OTP Send Successfully",
      status: false,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};
const verifyForgotPassword = async (req, res) => {
  try {
    const { otp, email } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email or OTP is missing",
        status: false,
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: "Invalid Email",
        status: false,
      });
    }

    const otpSchema = await OTP.findOne({ email, otp });
    if (!otpSchema) {
      return res.status(400).json({
        message: "Invalid Email or OTP",
        status: false,
      });
    }
    const payload = {
      userId: user._id,
    };
    const resetToken = getResetToken(payload);

    await OTP.deleteMany({ email, otp, type: "forgot" });

    res.status(200).json({
      message: "OTP is Verified",
      status: true,
      resetToken,
    });
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { newPassword, resetToken } = req.body;
    if (!newPassword) {
      return res.status(400).json({
        message: "Password missing",
        status: false,
      });
    }

    const isValidToken = verifyResetToken(resetToken);
    if (!isValidToken) {
      return res.status(401).json({
        message: "please send otp again",
        status: false,
      });
    }
    const userId = isValidToken?.userId;
    const user = await User.findById(userId);

    if (!user || !user.email) {
      return res.status(400).json({
        message: "please send otp again something went wrong",
        status: false,
      });
    }

    const passwordHash = await getPasswordHash(newPassword);

    user.password = passwordHash;
    await user.save();
    return res.status(201).json({
      message: "Password updated successfully",
      status: true,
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
  sendForgotPassword,
  verifyForgotPassword,
  resetPassword,
};
