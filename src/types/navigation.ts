import { CartItem } from './cart';

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Cart: undefined;
  Orders: undefined;
  History: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tab: undefined;
  Search: undefined;
  ProductDetail: { id: number };
  Checkout: { cart: CartItem[] };
  OrderDetail: { id: number | string };
};
