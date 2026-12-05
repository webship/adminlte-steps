@bootstrap-inside
Feature: The Bootstrap components inside the dashboard
  The dialogs, drop-down menus, tabs and alerts of a dashboard are Bootstrap's: the Bootstrap pack's own steps,
  loaded beside this pack, drive them on both versions (Bootstrap 5.3 under AdminLTE 4, 4.6 under 3.2).

  Background:
    Given I am on "/components.html"

  @critical
  Scenario: A dialog opens and closes
    When I open the "Export report" dialog
    Then the "Export report" dialog should show "exported as a spreadsheet"
    When I press Escape in the "Export report" dialog
    Then no dialog should be shown

  Scenario: Tabs, a drop-down menu of the top bar and an alert
    When I switch to the "This week" tab
    Then the "This week" tab should be active
    When I open the "Account" drop-down menu
    Then the "Account" drop-down menu should be shown
    When I dismiss the alert "The backup finished"
    Then I should not see the alert "The backup finished"
