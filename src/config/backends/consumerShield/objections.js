export const objections = {
  settlement:
    "Keystone Consumer Services is not debt settlement. It uses a debt validation approach with a fixed monthly structure.",

  monthlyPayment:
    "Keystone Consumer Services is often a strong fit when the prospect wants a defined monthly payment and program term.",

  guarantee:
    "No outcome can be guaranteed. Results depend on the account and creditor response.",

  credit:
    "This program is focused on addressing the debt itself, not promising credit improvement.",

  attorney:
    "Keystone Consumer Services is validation-focused, but it is not the same as an attorney-led settlement backend.",

  fixedPayment:
    "One of the biggest advantages of Keystone Consumer Services is the fixed payment structure, which gives the prospect a predictable monthly amount.",

  debtValidation:
    "Keystone Consumer Services is a debt validation program, meaning the focus is on challenging and verifying debts rather than settling them.",

  whyNotSettlement:
    "If the prospect wants debt validation and a fixed monthly structure, Keystone Consumer Services may be a better fit than settlement. If they want negotiated balance reduction, another backend may fit better.",

  timeline:
    "The term depends on the matched Keystone Consumer Services program tier, and each tier has a defined payment and term structure.",

  get(key) {
    return this[key] || null;
  }
};
