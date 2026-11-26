import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: (() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  })(),
  token: localStorage.getItem('token') || null,
  isLoading: false,
  error: null,

  setUser: (user) => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
    set({ user });
  },
  setToken: (token) => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
    set({ token });
  },
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null });
  },
}));

const loadCartFromStorage = () => {
  try {
    const saved = localStorage.getItem('cart');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.product && typeof item.product === 'object' && item.product._id);
  } catch {
    return [];
  }
};

const calculateTotalPrice = (items) => {
  if (!Array.isArray(items)) return 0;
  return items.reduce((total, item) => {
    const price = Number(item?.product?.price) || 0;
    const qty = Number(item?.quantity) || 1;
    return total + (price * qty);
  }, 0);
};

const saveCartToStorage = (items) => {
  try {
    localStorage.setItem('cart', JSON.stringify(items));
  } catch {
    console.error('Failed to save cart to localStorage');
  }
};

const initialCartItems = loadCartFromStorage();

export const useCartStore = create((set, get) => ({
  items: initialCartItems,
  totalPrice: calculateTotalPrice(initialCartItems),

  addItem: (product, quantity) => {
    if (!product || !product._id) return;
    const addQty = Number(quantity) || 1;
    set((state) => {
      const existingIndex = state.items.findIndex((item) => item.product?._id === product._id);
      let newItems;
      if (existingIndex > -1) {
        newItems = state.items.map((item, index) =>
          index === existingIndex
            ? { ...item, quantity: item.quantity + addQty }
            : item
        );
      } else {
        newItems = [...state.items, { product, quantity: addQty }];
      }
      const totalPrice = calculateTotalPrice(newItems);
      saveCartToStorage(newItems);
      return { items: newItems, totalPrice };
    });
  },

  removeItem: (productId) => {
    set((state) => {
      const items = state.items.filter((item) => item.product?._id !== productId);
      const totalPrice = calculateTotalPrice(items);
      saveCartToStorage(items);
      return { items, totalPrice };
    });
  },

  updateQuantity: (productId, quantity) => {
    const newQty = Math.max(1, Number(quantity) || 1);
    set((state) => {
      const items = state.items.map((item) =>
        item.product?._id === productId ? { ...item, quantity: newQty } : item
      );
      const totalPrice = calculateTotalPrice(items);
      saveCartToStorage(items);
      return { items, totalPrice };
    });
  },

  clearCart: () => {
    saveCartToStorage([]);
    set({ items: [], totalPrice: 0 });
  },
}));

const loadWishlistFromStorage = () => {
  try {
    const saved = localStorage.getItem('wishlist');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item._id);
  } catch {
    return [];
  }
};

const saveWishlistToStorage = (items) => {
  try {
    localStorage.setItem('wishlist', JSON.stringify(items));
  } catch {
    console.error('Failed to save wishlist to localStorage');
  }
};

export const useWishlistStore = create((set, get) => ({
  items: loadWishlistFromStorage(),

  isWishlisted: (productId) => get().items.some((product) => product?._id === productId),

  toggleItem: (product) => {
    if (!product || !product._id) return;
    set((state) => {
      const exists = state.items.some((item) => item?._id === product._id);
      const items = exists
        ? state.items.filter((item) => item?._id !== product._id)
        : [product, ...state.items];
      saveWishlistToStorage(items);
      return { items };
    });
  },

  removeItem: (productId) => {
    set((state) => {
      const items = state.items.filter((item) => item?._id !== productId);
      saveWishlistToStorage(items);
      return { items };
    });
  },
}));
