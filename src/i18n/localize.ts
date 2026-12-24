import { getTranslations, type Translations } from "./index";
import type { Locale } from "./config";

type ErrorKey = keyof Translations["errors"];

const exactMessages: Record<string, ErrorKey> = {
  "This field is required.": "required",
  "Invalid amount.": "invalidAmount",
  "Payment exceeds remaining balance.": "overpayment",
  "Payment amount must be greater than zero.": "negativePayment",
  "Insufficient stock for this product.": "insufficientStock",
  "Name is required.": "nameRequired",
  "Email is required.": "emailRequired",
  "Invalid email format.": "invalidEmail",
  "Invalid phone number.": "invalidPhone",
  "A customer with this email or phone already exists.": "duplicateCustomer",
  "A supplier with this email or phone already exists.": "duplicateSupplier",
  "A user with this email already exists.": "duplicateUser",
  "Cannot delete a customer with existing sales.": "cannotDeleteCustomer",
  "Cannot delete a supplier with existing purchases or products.": "cannotDeleteSupplier",
  "SKU and name are required.": "skuNameRequired",
  "Password must be at least 8 characters.": "passwordTooShort",
  "Cannot deactivate or demote the last active admin.": "lastAdmin",
  "You cannot delete your own account.": "cannotDeleteSelf",
  "Cannot delete the last active admin.": "cannotDeleteLastAdmin",
  "Invalid adjustment.": "invalidAdjustment",
  "Product not found.": "productNotFound",
  "Stock cannot be negative.": "negativeStock",
  "You do not have permission to perform this action.": "forbidden",
  "You do not have permission to manage products.": "forbidden",
  "You do not have permission to manage categories.": "forbidden",
  "You do not have permission to manage users.": "forbidden",
  "You do not have permission to update settings.": "forbidden",
  "You do not have permission to adjust stock.": "forbidden",
  "You do not have permission to create sales.": "forbidden",
  "You do not have permission to delete sales.": "forbidden",
  "You do not have permission to create sale returns.": "forbidden",
  "You do not have permission to cancel returns.": "forbidden",
  "You do not have permission to create customers.": "forbidden",
  "You do not have permission to update customers.": "forbidden",
  "You do not have permission to delete customers.": "forbidden",
  "You do not have permission to create suppliers.": "forbidden",
  "You do not have permission to update suppliers.": "forbidden",
  "You do not have permission to delete suppliers.": "forbidden",
  "You do not have permission to create purchases.": "forbidden",
  "You do not have permission to delete purchases.": "forbidden",
  "You do not have permission to record payments.": "forbidden",
  "You do not have permission to delete payments.": "forbidden",
  "Forbidden": "forbidden",
  "Unauthorized": "unauthorized",
  "Your session has expired. Please sign in again.": "unauthorized",
  "Invalid email or password.": "invalidCredentials",
  "Invalid language.": "invalidLanguage",
  "Name is too long.": "nameTooLong",
  "A category with this name already exists.": "duplicateCategory",
  "Cannot delete a category with linked products.": "cannotDeleteCategory",
  "A valid customer is required.": "validCustomerRequired",
  "A valid supplier is required.": "validSupplierRequired",
  "Customer does not exist.": "customerDoesNotExist",
  "Supplier does not exist.": "supplierDoesNotExist",
  "Sale does not exist.": "saleDoesNotExist",
  "Purchase does not exist.": "purchaseDoesNotExist",
  "At least one product is required.": "atLeastOneProduct",
  "Invalid product.": "invalidProduct",
  "Quantity must be a positive integer.": "quantityPositiveInteger",
  "Return quantity must be a positive integer.": "returnQuantityPositiveInteger",
  "Purchase price cannot be negative.": "purchasePriceNegative",
  "Selling price cannot be negative.": "sellingPriceNegative",
  "Discount cannot be negative.": "discountNegative",
  "Discount cannot exceed subtotal.": "discountExceedsSubtotal",
  "One or more products do not exist.": "productsDoNotExist",
  "Invalid payment method.": "invalidPaymentMethod",
  "Sale does not belong to this customer.": "saleNotBelongCustomer",
  "Purchase does not belong to this supplier.": "purchaseNotBelongSupplier",
  "Payment exceeds the customer's total outstanding balance.": "exceedsCustomerOutstanding",
  "Payment exceeds the supplier's total payable balance.": "exceedsSupplierPayable",
  "Payment exceeds the remaining balance of this invoice.": "exceedsInvoiceRemaining",
  "Payment exceeds the remaining balance of this purchase.": "exceedsPurchaseRemaining",
  "Invalid purchase items.": "invalidPurchaseItems",
  "Invalid sale items.": "invalidSaleItems",
  "Cannot delete a sale with recorded payments.": "cannotDeleteSaleWithPayments",
  "Cannot delete a purchase with recorded payments.": "cannotDeletePurchaseWithPayments",
  "Payment not found.": "paymentNotFound",
  "A valid sale is required.": "validSaleRequired",
  "At least one return item is required.": "atLeastOneReturnItem",
  "Invalid return condition.": "invalidReturnCondition",
  "Refund amount cannot be negative.": "refundAmountNegative",
  "Invalid refund method.": "invalidRefundMethod",
  "Refund amount cannot exceed return total.": "refundExceedsReturnTotal",
  "Credit amount cannot be negative.": "creditAmountNegative",
  "Refund plus credit must equal return total.": "refundCreditMustEqualTotal",
  "Refund method is required when refunding.": "refundMethodRequired",
  "Invalid return items.": "invalidReturnItems",
  "Cancellation reason is required.": "cancellationReasonRequired",
  "Invalid return.": "invalidReturn",
  "Return does not exist.": "returnDoesNotExist",
  "Return is already cancelled.": "returnAlreadyCancelled",
  "Shop name is required.": "shopNameRequired",
  "Invoice prefix is required.": "invoicePrefixRequired",
  "Failed to record payment. Please try again.": "failedRecordPayment",
  "Failed to delete payment. Please try again.": "failedDeletePayment",
};

const dynamicMessages: { pattern: RegExp; key: ErrorKey; param: string }[] = [
  { pattern: /^Insufficient stock for product (\d+)\.$/, key: "insufficientStockForProduct", param: "id" },
  { pattern: /^Product (\d+) was not part of this sale\.$/, key: "productNotPartSale", param: "id" },
  { pattern: /^Return quantity exceeds available quantity for product (\d+)\.$/, key: "returnQtyExceeds", param: "id" },
  { pattern: /^Insufficient stock to reverse return for product (\d+)\.$/, key: "insufficientStockReverse", param: "id" },
  { pattern: /^Too many attempts\. Try again in (\d+) seconds\.$/, key: "tooManyAttemptsSeconds", param: "seconds" },
];

export function localizeMessage(locale: Locale, message: string): string {
  if (locale === "en") return message;

  const t = getTranslations(locale);
  const exactKey = exactMessages[message];
  if (exactKey) return t.errors[exactKey];

  for (const rule of dynamicMessages) {
    const match = message.match(rule.pattern);
    if (match) return t.errors[rule.key].replace(`{${rule.param}}`, match[1]);
  }

  return message;
}
