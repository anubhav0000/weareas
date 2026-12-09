# Expense tracking improvements

## What will change
- Add a period selector for this month, the last 45 days, and all expenses; update the visible total and category breakdown for the selected period.
- Add a locally saved parent-payment amount. Show total money received and the remaining amount to cover, based on all recorded expenses.
- Add a discreet lock control. Password `2007` opens an edit session for changing an expense’s name, date, category, or amount; reloading the app locks editing again.
- Add a two-choice Home / Expenses dropdown.
- Keep all expense information on this device and preserve the existing rupee display.

## Technical approach
- Extend the existing local-storage expense screen and use the project’s existing controls and styling.
- Validate the filter totals, parent balance, edit lock/reload behavior, and navigation in the running preview.
- Ensure content pages have their own required title, description, Open Graph, and Twitter metadata.
