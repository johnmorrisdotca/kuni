import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import "@johnmorrisdotca/kuni/picker/define";

@Component({
  selector: "app-address",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<kuni-picker country="CA" state="CA-ON" city="Toronto" required></kuni-picker>`,
})
export class AddressComponent {}
