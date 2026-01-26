# Web Element Test Cases

Comprehensive test cases for common web elements.

---

## 1. Login Form

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| L01 | Valid login | Enter valid username and password, click submit | User logged in, redirected to dashboard |
| L02 | Invalid username | Enter invalid username, valid password | Error message displayed |
| L03 | Invalid password | Enter valid username, invalid password | Error message displayed |
| L04 | Empty username | Leave username empty, enter password | Validation error for username |
| L05 | Empty password | Enter username, leave password empty | Validation error for password |
| L06 | Empty both fields | Leave both fields empty | Validation errors for both fields |
| L07 | Case sensitivity | Enter username with different case | Verify case handling per requirements |
| L08 | Remember me | Check "remember me", login, close browser, reopen | User remains logged in |
| L09 | Forgot password link | Click forgot password | Redirected to password recovery |
| L10 | Account locked | Enter wrong password multiple times | Account locked after X attempts |
| L11 | Session timeout | Login, wait for session timeout | User logged out automatically |
| L12 | Concurrent sessions | Login from two browsers/devices | Verify behavior per requirements |

### Security Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| L13 | SQL injection | Enter `' OR '1'='1` in username | No unauthorized access |
| L14 | XSS attack | Enter `<script>alert('xss')</script>` | Script not executed |
| L15 | Password masking | Enter password | Characters displayed as dots/asterisks |
| L16 | HTTPS | Check connection | Login form uses HTTPS |
| L17 | Brute force | Multiple rapid login attempts | Rate limiting applied |
| L18 | Password in URL | Submit form | Password not visible in URL |

### UI/UX Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| L19 | Tab order | Press Tab through fields | Logical order: username → password → submit |
| L20 | Enter key submit | Fill form, press Enter | Form submitted |
| L21 | Error message clarity | Trigger error | Clear, user-friendly message |
| L22 | Loading indicator | Submit form | Loading spinner shown |
| L23 | Placeholder text | View empty fields | Helpful placeholder text |
| L24 | Autofill | Browser autofill | Fields populated correctly |

---

## 2. Registration Form

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| R01 | Valid registration | Fill all required fields correctly | Account created successfully |
| R02 | Duplicate email | Register with existing email | Error: email already exists |
| R03 | Duplicate username | Register with existing username | Error: username taken |
| R04 | Password mismatch | Enter different passwords in confirm | Validation error |
| R05 | Weak password | Enter password without requirements | Error listing requirements |
| R06 | Invalid email format | Enter "invalid-email" | Validation error |
| R07 | Required fields | Submit with empty required fields | Errors for each required field |
| R08 | Optional fields | Submit without optional fields | Registration successful |
| R09 | Terms checkbox | Submit without accepting terms | Error: must accept terms |
| R10 | Email verification | Complete registration | Verification email sent |

### Validation Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| R11 | Username min length | Enter username < min chars | Validation error |
| R12 | Username max length | Enter username > max chars | Input truncated or error |
| R13 | Username special chars | Enter username with @#$% | Verify per requirements |
| R14 | Password min length | Enter password < 8 chars | Validation error |
| R15 | Password complexity | Enter password without number/symbol | Validation error |
| R16 | Phone format | Enter invalid phone format | Validation error |
| R17 | Date of birth | Enter future date | Validation error |
| R18 | Age restriction | Enter DOB making user under 18 | Error if age-restricted |

---

## 3. Text Input Fields

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| T01 | Normal input | Type regular text | Text displayed correctly |
| T02 | Max length | Type beyond max length | Input stops at max or shows error |
| T03 | Min length | Submit with less than min | Validation error |
| T04 | Copy/Paste | Paste text into field | Text pasted correctly |
| T05 | Cut | Select and cut text | Text removed, in clipboard |
| T06 | Undo/Redo | Ctrl+Z / Ctrl+Y | Text changes reversed/reapplied |
| T07 | Special characters | Enter <>'"&;/ | Characters handled correctly |
| T08 | Unicode | Enter émojis 🎉 and accents café | Displayed correctly |
| T09 | Leading/trailing spaces | Enter "  text  " | Verify trim behavior |
| T10 | Only spaces | Enter "     " | Validation error if required |
| T11 | Numeric in text field | Enter numbers | Accepted or rejected per type |
| T12 | Clear field | Clear existing text | Field emptied |

### Boundary Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| T13 | Empty field | Leave empty, submit | Validation if required |
| T14 | Single character | Enter "a" | Accepted if >= min length |
| T15 | Exact max length | Enter exactly max chars | Accepted |
| T16 | Max length + 1 | Enter max + 1 chars | Truncated or rejected |

---

## 4. Dropdown / Select

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| D01 | Select option | Click dropdown, select option | Option selected, displayed |
| D02 | Default value | Load page | Default option shown |
| D03 | All options | Open dropdown | All options visible |
| D04 | Keyboard navigation | Use arrow keys | Navigate through options |
| D05 | Type to search | Type first letter | Jump to matching option |
| D06 | Required field | Submit without selection | Validation error |
| D07 | Disabled option | Try to select disabled option | Option not selectable |
| D08 | Long option text | View long option | Text truncated with ellipsis or wrapped |
| D09 | Many options | Open dropdown with 100+ items | Scrollable list |
| D10 | Dependent dropdown | Select country | States/cities dropdown updates |

### Multi-Select Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| D11 | Select multiple | Ctrl+click options | Multiple options selected |
| D12 | Deselect | Click selected option | Option deselected |
| D13 | Select all | Click "select all" | All options selected |
| D14 | Clear all | Click "clear" | All options deselected |
| D15 | Max selections | Try to exceed max | Error or prevented |

---

## 5. Checkboxes

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| C01 | Check | Click unchecked checkbox | Checkbox checked |
| C02 | Uncheck | Click checked checkbox | Checkbox unchecked |
| C03 | Default state | Load page | Correct default state |
| C04 | Label click | Click checkbox label | Checkbox toggled |
| C05 | Required checkbox | Submit without checking required | Validation error |
| C06 | Keyboard toggle | Focus and press Space | Checkbox toggled |
| C07 | Disabled checkbox | Try to toggle disabled | No change |
| C08 | Indeterminate state | Parent with partial children | Shows indeterminate state |

### Group Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| C09 | Select all | Check "select all" | All checkboxes checked |
| C10 | Deselect all | Uncheck "select all" | All checkboxes unchecked |
| C11 | Partial selection | Check some in group | "Select all" indeterminate |
| C12 | Min selection | Submit with less than min | Validation error |
| C13 | Max selection | Try to exceed max | Prevented or error |

---

## 6. Radio Buttons

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| RB01 | Select option | Click radio button | Option selected, others deselected |
| RB02 | Change selection | Click different option | New option selected |
| RB03 | Default selection | Load page | Default option pre-selected |
| RB04 | No default | Load page | No option selected |
| RB05 | Required field | Submit without selection | Validation error |
| RB06 | Label click | Click radio label | Radio selected |
| RB07 | Keyboard | Arrow keys in group | Navigate and select |
| RB08 | Disabled option | Try to select disabled | Cannot select |

---

## 7. Buttons

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| B01 | Click button | Click enabled button | Action executed |
| B02 | Disabled button | Click disabled button | No action |
| B03 | Double click | Double click submit | Single action (debounced) |
| B04 | Keyboard activation | Focus + Enter/Space | Button activated |
| B05 | Loading state | Click submit button | Button shows loading, disabled |
| B06 | Success state | Complete action | Success feedback shown |
| B07 | Error state | Action fails | Error feedback shown |
| B08 | Icon button | Click icon-only button | Action executed |
| B09 | Button group | Click toggle button | State changed, others deactivated |

---

## 8. Tables

### Display Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TB01 | Load data | Open page | Table displays data |
| TB02 | Empty state | No data available | "No data" message shown |
| TB03 | Loading state | Data loading | Loading indicator shown |
| TB04 | Column headers | View table | Headers displayed correctly |
| TB05 | Row count | View table | Correct number of rows |
| TB06 | Cell content | View cells | Data displayed correctly |
| TB07 | Long content | Cell with long text | Truncated with tooltip or wrapped |
| TB08 | Responsive | Resize window | Table adapts or scrolls |

### Sorting Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TB09 | Sort ascending | Click column header | Sorted A-Z or 0-9 |
| TB10 | Sort descending | Click sorted column again | Sorted Z-A or 9-0 |
| TB11 | Sort indicator | Sort column | Arrow indicates direction |
| TB12 | Multi-column sort | Shift+click columns | Sort by multiple columns |
| TB13 | Sort numbers | Sort numeric column | Numeric order (not alphabetic) |
| TB14 | Sort dates | Sort date column | Chronological order |
| TB15 | Sort with nulls | Sort column with empty values | Nulls first or last |

### Filtering Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TB16 | Text filter | Type in filter input | Matching rows shown |
| TB17 | Clear filter | Clear filter input | All rows shown |
| TB18 | No results | Filter with no matches | "No results" message |
| TB19 | Multiple filters | Apply filters to columns | Combined filtering |
| TB20 | Date range filter | Select date range | Rows in range shown |
| TB21 | Numeric filter | Filter > or < value | Matching rows shown |

### Pagination Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TB22 | Page size | Select 10/25/50/100 | Correct number of rows |
| TB23 | Next page | Click next | Next page of data |
| TB24 | Previous page | Click previous | Previous page of data |
| TB25 | First page | Click first | First page shown |
| TB26 | Last page | Click last | Last page shown |
| TB27 | Page number | Click specific page | Correct page shown |
| TB28 | Page info | View pagination | "Showing 1-10 of 100" |

### Selection Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TB29 | Select row | Click row checkbox | Row selected, highlighted |
| TB30 | Deselect row | Click selected checkbox | Row deselected |
| TB31 | Select all | Click header checkbox | All rows selected |
| TB32 | Bulk action | Select rows, click action | Action applied to selected |
| TB33 | Selection count | Select rows | "X selected" shown |

### Action Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TB34 | Row click | Click row | Detail view or action |
| TB35 | Edit button | Click edit in row | Edit mode or dialog |
| TB36 | Delete button | Click delete in row | Confirmation dialog |
| TB37 | Inline edit | Double-click cell | Cell becomes editable |
| TB38 | Export | Click export button | Data downloaded |

---

## 9. Modal / Dialog

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| M01 | Open modal | Click trigger button | Modal opens |
| M02 | Close X button | Click X button | Modal closes |
| M03 | Close backdrop | Click outside modal | Modal closes (if configured) |
| M04 | Close Escape | Press Escape key | Modal closes |
| M05 | Focus trap | Tab through modal | Focus stays in modal |
| M06 | Initial focus | Open modal | First input focused |
| M07 | Return focus | Close modal | Focus returns to trigger |
| M08 | Scroll lock | Open modal | Background doesn't scroll |
| M09 | Nested modal | Open modal from modal | Both displayed correctly |
| M10 | Confirm action | Click confirm button | Action executed, modal closes |
| M11 | Cancel action | Click cancel button | No action, modal closes |

### Validation Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| M12 | Form validation | Submit invalid data | Errors shown in modal |
| M13 | Required fields | Submit empty required | Validation errors |
| M14 | Unsaved changes | Close with changes | Confirmation prompt |

---

## 10. File Upload

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| F01 | Select file | Click upload, select file | File selected |
| F02 | Drag and drop | Drag file to zone | File accepted |
| F03 | Upload progress | Upload large file | Progress bar shown |
| F04 | Upload success | Complete upload | Success message |
| F05 | Cancel upload | Click cancel during upload | Upload cancelled |
| F06 | Remove file | Click remove on uploaded file | File removed |
| F07 | Preview | Upload image | Preview thumbnail shown |
| F08 | Multiple files | Select multiple files | All files listed |

### Validation Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| F09 | Invalid type | Upload .exe when only .pdf allowed | Error: invalid file type |
| F10 | File too large | Upload file > max size | Error: file too large |
| F11 | File too small | Upload file < min size | Error: file too small |
| F12 | Empty file | Upload 0 byte file | Error: empty file |
| F13 | Max files | Upload more than max allowed | Error: too many files |
| F14 | Duplicate file | Upload same file twice | Error or renamed |

### Security Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| F15 | Malicious file | Upload file with script | File rejected or sanitized |
| F16 | Wrong extension | Upload .exe renamed to .jpg | Detected and rejected |

---

## 11. Date Picker

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| DP01 | Open picker | Click date field | Calendar opens |
| DP02 | Select date | Click date in calendar | Date selected, shown in field |
| DP03 | Navigate months | Click prev/next arrows | Month changes |
| DP04 | Navigate years | Click year selector | Year selection shown |
| DP05 | Today button | Click "Today" | Today's date selected |
| DP06 | Clear button | Click clear | Field emptied |
| DP07 | Manual input | Type date in field | Date parsed and shown |
| DP08 | Close picker | Click outside | Picker closes |

### Validation Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| DP09 | Min date | Select date before min | Error or disabled |
| DP10 | Max date | Select date after max | Error or disabled |
| DP11 | Invalid format | Type "abc" in field | Validation error |
| DP12 | Invalid date | Type "31/02/2024" | Validation error |
| DP13 | Disabled dates | Try to select weekend | Cannot select |

### Range Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| DP14 | Select start date | Click first date | Start date set |
| DP15 | Select end date | Click second date | Range selected |
| DP16 | End before start | Select end < start | Error or swap dates |
| DP17 | Highlight range | Select range | Dates in range highlighted |

---

## 12. Search

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| S01 | Basic search | Type query, press Enter | Results displayed |
| S02 | Search button | Type query, click search | Results displayed |
| S03 | Empty search | Search with empty field | All results or error |
| S04 | No results | Search non-existent term | "No results" message |
| S05 | Clear search | Click clear/X | Field cleared, all results |
| S06 | Search suggestions | Type partial query | Autocomplete suggestions |
| S07 | Select suggestion | Click suggestion | Search executed |
| S08 | Highlight matches | View results | Search term highlighted |
| S09 | Result count | View results | "X results found" shown |

### Advanced Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| S10 | Filters | Apply search filters | Filtered results |
| S11 | Special characters | Search "c++" | Correct results |
| S12 | Case insensitive | Search "TEST" vs "test" | Same results |
| S13 | Partial match | Search "prog" for "programming" | Results found |
| S14 | Debounce | Type quickly | Single search request |
| S15 | Recent searches | Click search field | Recent searches shown |

---

## 13. Navigation Menu

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| N01 | Click menu item | Click nav link | Navigate to page |
| N02 | Active state | View current page | Menu item highlighted |
| N03 | Dropdown menu | Hover/click parent | Submenu opens |
| N04 | Close dropdown | Click away | Submenu closes |
| N05 | Keyboard nav | Use arrow keys | Navigate menu |
| N06 | Mobile menu | Click hamburger | Mobile menu opens |
| N07 | Close mobile menu | Click X or outside | Menu closes |

### Responsive Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| N08 | Desktop view | Wide viewport | Full menu visible |
| N09 | Tablet view | Medium viewport | Possibly condensed |
| N10 | Mobile view | Narrow viewport | Hamburger menu |
| N11 | Menu transitions | Open/close menu | Smooth animation |

---

## 14. Notifications / Alerts

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| NT01 | Success alert | Trigger success action | Green success message |
| NT02 | Error alert | Trigger error | Red error message |
| NT03 | Warning alert | Trigger warning | Yellow warning message |
| NT04 | Info alert | Trigger info | Blue info message |
| NT05 | Auto dismiss | Wait for timeout | Alert disappears |
| NT06 | Manual dismiss | Click close button | Alert closes |
| NT07 | Multiple alerts | Trigger multiple | All alerts shown, stacked |
| NT08 | Action button | Click alert action | Action executed |

### Toast Notifications
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| NT09 | Toast position | Trigger toast | Appears in correct corner |
| NT10 | Toast duration | Wait | Disappears after duration |
| NT11 | Toast hover | Hover on toast | Pause auto-dismiss |
| NT12 | Toast queue | Rapid triggers | Toasts queued, shown in order |

---

## 15. Accordion / Collapsible

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| A01 | Expand section | Click header | Content expands |
| A02 | Collapse section | Click expanded header | Content collapses |
| A03 | Default state | Load page | Correct sections expanded |
| A04 | Animation | Expand/collapse | Smooth animation |
| A05 | Icon rotation | Toggle section | Arrow/icon rotates |
| A06 | Keyboard | Enter on focused header | Section toggles |
| A07 | Multiple open | Allow multiple expanded | Multiple sections open |
| A08 | Single open | Only one allowed | Others collapse |
| A09 | Nested accordion | Expand nested section | Works independently |

---

## 16. Tabs

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TAB01 | Switch tab | Click tab | Content changes |
| TAB02 | Active indicator | View tabs | Active tab highlighted |
| TAB03 | Default tab | Load page | Correct tab active |
| TAB04 | Keyboard nav | Arrow keys | Navigate between tabs |
| TAB05 | Tab from URL | Load with #tab2 | Correct tab active |
| TAB06 | Disabled tab | Click disabled tab | Cannot select |
| TAB07 | Dynamic tabs | Add/remove tabs | UI updates correctly |
| TAB08 | Scrollable tabs | Many tabs | Scroll arrows appear |

---

## 17. Carousel / Slider

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| CR01 | Next slide | Click next arrow | Next slide shown |
| CR02 | Previous slide | Click prev arrow | Previous slide shown |
| CR03 | Dot navigation | Click dot indicator | Corresponding slide shown |
| CR04 | Auto-play | Wait | Slides auto-advance |
| CR05 | Pause on hover | Hover on carousel | Auto-play pauses |
| CR06 | Swipe gesture | Swipe left/right | Slide changes |
| CR07 | Loop | Navigate past last | Returns to first |
| CR08 | Keyboard | Arrow keys when focused | Navigate slides |

---

## 18. Tooltip

### Functional Tests
| ID | Test Case | Steps | Expected Result |
|----|-----------|-------|-----------------|
| TT01 | Show on hover | Hover element | Tooltip appears |
| TT02 | Hide on leave | Mouse leave | Tooltip disappears |
| TT03 | Show delay | Hover element | Appears after delay |
| TT04 | Position | Trigger tooltip | Correct position (top/bottom/left/right) |
| TT05 | Viewport edge | Tooltip near edge | Repositions to stay visible |
| TT06 | Keyboard focus | Focus element | Tooltip shows |
| TT07 | Long content | Long tooltip text | Proper wrapping |
| TT08 | HTML content | Tooltip with formatting | HTML rendered correctly |

---

## Cross-Browser Testing

| Browser | Versions to Test |
|---------|-----------------|
| Chrome | Latest, Latest-1 |
| Firefox | Latest, Latest-1 |
| Safari | Latest (macOS, iOS) |
| Edge | Latest |
| Mobile Chrome | Latest (Android) |
| Mobile Safari | Latest (iOS) |

---

## Accessibility Testing (WCAG 2.1)

| ID | Test Case | Expected Result |
|----|-----------|-----------------|
| A11Y01 | Keyboard navigation | All interactive elements reachable |
| A11Y02 | Focus visible | Clear focus indicator |
| A11Y03 | Screen reader | All content announced |
| A11Y04 | Color contrast | Minimum 4.5:1 ratio |
| A11Y05 | Alt text | All images have alt text |
| A11Y06 | Form labels | All inputs have labels |
| A11Y07 | Error identification | Errors announced |
| A11Y08 | Skip links | Skip to main content |
| A11Y09 | Heading hierarchy | Logical h1-h6 order |
| A11Y10 | ARIA labels | Dynamic content announced |

---

## Performance Testing

| ID | Test Case | Expected Result |
|----|-----------|-----------------|
| P01 | Page load time | < 3 seconds |
| P02 | Time to interactive | < 5 seconds |
| P03 | Large data table | Renders < 2 seconds |
| P04 | Image loading | Lazy loading works |
| P05 | Infinite scroll | New items load smoothly |
| P06 | Memory leaks | No increase over time |
