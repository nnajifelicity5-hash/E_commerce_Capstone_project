const { AppError } = require('./errorHandler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

function parsePositiveInt(value, fieldName = 'id') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, `${fieldName} must be a positive integer.`);
  }
  return num;
}

function assertValid(errors) {
  if (errors.length > 0) {
    throw new AppError(400, 'Validation failed.', errors);
  }
}

function validateRegister(body = {}) {
  const errors = [];
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (fullName.length < 2 || fullName.length > 120) {
    errors.push({ field: 'fullName', message: 'Full name must be between 2 and 120 characters.' });
  }
  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }
  if (password.length < 6 || password.length > 72) {
    errors.push({ field: 'password', message: 'Password must be between 6 and 72 characters.' });
  }

  assertValid(errors);
  return {
    fullName,
    email,
    password,
    phone: typeof body.phone === 'string' ? body.phone.trim() || null : null,
    address: typeof body.address === 'string' ? body.address.trim() || null : null,
  };
}

function validateLogin(body = {}) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }
  if (!password) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  assertValid(errors);
  return { email, password };
}

function validateProfileUpdate(body = {}) {
  const errors = [];
  const updates = {};

  if (body.fullName !== undefined) {
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    if (fullName.length < 2 || fullName.length > 120) {
      errors.push({ field: 'fullName', message: 'Full name must be between 2 and 120 characters.' });
    } else {
      updates.fullName = fullName;
    }
  }
  if (body.phone !== undefined) {
    const phone = body.phone === null ? null : String(body.phone).trim();
    if (phone && phone.length > 30) {
      errors.push({ field: 'phone', message: 'Phone must be 30 characters or fewer.' });
    } else {
      updates.phone = phone || null;
    }
  }
  if (body.address !== undefined) {
    const address = body.address === null ? null : String(body.address).trim();
    if (address && address.length > 255) {
      errors.push({ field: 'address', message: 'Address must be 255 characters or fewer.' });
    } else {
      updates.address = address || null;
    }
  }

  if (Object.keys(updates).length === 0 && errors.length === 0) {
    errors.push({ field: 'body', message: 'At least one profile field is required.' });
  }

  assertValid(errors);
  return updates;
}

function validateCategory(body = {}, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 100) {
      errors.push({ field: 'name', message: 'Category name must be between 2 and 100 characters.' });
    } else {
      data.name = name;
    }
  }
  if (body.description !== undefined) {
    data.description = body.description === null ? null : String(body.description).trim() || null;
  }

  if (partial && Object.keys(data).length === 0 && errors.length === 0) {
    errors.push({ field: 'body', message: 'Provide at least one category field to update.' });
  }

  assertValid(errors);
  return data;
}

function validateProduct(body = {}, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 160) {
      errors.push({ field: 'name', message: 'Product name must be between 2 and 160 characters.' });
    } else {
      data.name = name;
    }
  }

  if (!partial || body.categoryId !== undefined) {
    const categoryId = Number(body.categoryId);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      errors.push({ field: 'categoryId', message: 'categoryId must be a positive integer.' });
    } else {
      data.categoryId = categoryId;
    }
  }

  if (!partial || body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      errors.push({ field: 'price', message: 'price must be a non-negative number.' });
    } else {
      data.price = Number(price.toFixed(2));
    }
  }

  if (!partial || body.stockQuantity !== undefined) {
    const stock = body.stockQuantity === undefined ? 0 : Number(body.stockQuantity);
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push({ field: 'stockQuantity', message: 'stockQuantity must be a non-negative integer.' });
    } else {
      data.stockQuantity = stock;
    }
  }

  if (body.description !== undefined) {
    data.description = body.description === null ? null : String(body.description).trim() || null;
  }

  if (body.imageUrl !== undefined) {
    const url = body.imageUrl === null ? null : String(body.imageUrl).trim();
    if (url && url.length > 500) {
      errors.push({ field: 'imageUrl', message: 'imageUrl must be 500 characters or fewer.' });
    } else {
      data.imageUrl = url || null;
    }
  }

  if (body.isActive !== undefined) {
    const val = body.isActive;
    if (val === true || val === 'true' || val === 1 || val === '1') {
      data.isActive = 1;
    } else if (val === false || val === 'false' || val === 0 || val === '0') {
      data.isActive = 0;
    } else {
      errors.push({ field: 'isActive', message: 'isActive must be a boolean.' });
    }
  }

  assertValid(errors);
  return data;
}

function validateCartAdd(body = {}) {
  const errors = [];
  const productId = Number(body.productId);
  const quantity = body.quantity === undefined ? 1 : Number(body.quantity);

  if (!Number.isInteger(productId) || productId <= 0) {
    errors.push({ field: 'productId', message: 'productId must be a positive integer.' });
  }
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 999) {
    errors.push({ field: 'quantity', message: 'quantity must be an integer between 1 and 999.' });
  }

  assertValid(errors);
  return { productId, quantity };
}

function validateCartUpdate(body = {}) {
  const errors = [];
  const quantity = Number(body.quantity);

  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 999) {
    errors.push({ field: 'quantity', message: 'quantity must be an integer between 1 and 999.' });
  }

  assertValid(errors);
  return { quantity };
}

function validateCreateOrder(body = {}) {
  const errors = [];
  const shippingAddress = typeof body.shippingAddress === 'string' ? body.shippingAddress.trim() : '';

  if (shippingAddress.length < 5 || shippingAddress.length > 255) {
    errors.push({
      field: 'shippingAddress',
      message: 'Shipping address must be between 5 and 255 characters.',
    });
  }

  assertValid(errors);
  return {
    shippingAddress,
    notes: typeof body.notes === 'string' ? body.notes.trim() || null : null,
  };
}

function validateOrderStatus(body = {}) {
  const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';
  if (!ALLOWED_ORDER_STATUSES.includes(status)) {
    throw new AppError(400, 'Validation failed.', [
      {
        field: 'status',
        message: `status must be one of: ${ALLOWED_ORDER_STATUSES.join(', ')}.`,
      },
    ]);
  }
  return status;
}

module.exports = {
  ALLOWED_ORDER_STATUSES,
  parsePositiveInt,
  validateRegister,
  validateLogin,
  validateProfileUpdate,
  validateCategory,
  validateProduct,
  validateCartAdd,
  validateCartUpdate,
  validateCreateOrder,
  validateOrderStatus,
};
