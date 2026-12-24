
import bcrypt from 'bcrypt';
import User from '../../models/user.js';
import type { RegisterInput, LoginInput} from './auth.schema.js';
import jwt from 'jsonwebtoken';
import {randomBytes,createHash} from 'crypto';


const salt= parseInt(process.env.SALT || '12', 10);

const jwtSecret = process.env.JWT_ACCESS_SECRET;

  if (!jwtSecret) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
  }


const hashRefreshToken = (token: string): string => {
  return createHash('sha256').update(token).digest('hex');
};

export const registerUser = async (input: RegisterInput) => {
  const { name, email, password } = input;

  // Check for an existing account
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error('Email is already registered');
  }
  
  // Hash password
  const passwordHash = await bcrypt.hash(password, salt);

  // Create user
  const user = await User.create({
    name,
    email,
    passwordHash,
  });

  // Return safe user information
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
};

export const loginUser = async (input: LoginInput) => {
  const { email, password } = input;

  
  const user = await User.findOne({ email })
    .select('+passwordHash');

  if (!user) {
    throw new Error('Invalid email or password');
  }

  // 2. Verify password.
  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  // 3. Generate access token.
 
  const accessToken = jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: '15m',
    }
  );

  // 4. Generate refresh token.
  const refreshToken = randomBytes(64).toString('hex');
  const refreshTokenHash = hashRefreshToken(refreshToken);

  const refreshTokenExpiresAt = new Date(
  Date.now() + 7 * 24 * 60 * 60 * 1000
  );

  user.refreshTokenHash = refreshTokenHash;
  user.refreshTokenExpiresAt = refreshTokenExpiresAt;

  await user.save();

  // 6. Return tokens and safe user information.
  return {
    accessToken,
    refreshToken,

    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const refreshAccessToken = async (token: string) => {
  if (!token) {
    throw new Error('Refresh token is required');
  }

  const oldTokenHash = hashRefreshToken(token);
  const now = new Date();

  // Find the user with a matching, unexpired refresh token.
  const user = await User.findOne({
    refreshTokenHash: oldTokenHash,
    refreshTokenExpiresAt: { $gt: now },
  });

  if (!user) {
    throw new Error('Invalid or expired refresh token');
  }

  // Generate new tokens.
  const newRefreshToken = randomBytes(64).toString('hex');
  const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

  const newRefreshTokenExpiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  );

  const newAccessToken = jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: '15m',
    }
  );

  // Atomically replace the old refresh token.
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      refreshTokenHash: oldTokenHash,
      refreshTokenExpiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: newRefreshTokenHash,
        refreshTokenExpiresAt: newRefreshTokenExpiresAt,
      },
    },
    {
      new: true,
    }
  );

  // Another request may have rotated the token first.
  if (!updatedUser) {
    throw new Error('Invalid or expired refresh token');
  }

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
    },
  };
};

export const getCurrentUser = async (userId: string) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
};

export const logoutUser = async (userId: string) => {
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $unset: {
        refreshTokenHash: 1,
        refreshTokenExpiresAt: 1,
      },
    },
    {
      new: true,
    }
  );

  if (!user) {
    throw new Error('User not found');
  }

  return { message: 'Logout successful' };
};


