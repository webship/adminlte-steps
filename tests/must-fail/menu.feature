@must-fail
Feature: Assertions on the tree menu that must fail
  Each scenario asserts something that is not true on the demo site, at its last step.

  Scenario: A collapsed item is not expanded
    Fails with: Expected the "Reports" sidebar menu item to be expanded, but its submenu is hidden
    Given I am on "/index.html"
    Then the "Reports" sidebar menu item should be expanded

  Scenario: An expanded item is not collapsed
    Fails with: Expected the "Reports" sidebar menu item to be collapsed, but its submenu is shown
    Given I am on "/cards.html"
    Then the "Reports" sidebar menu item should be collapsed

  Scenario: An item without a submenu does not open
    Fails with: Could not expand the "Dashboard" sidebar menu item: it has no submenu.
    Given I am on "/index.html"
    When I expand the "Dashboard" sidebar menu item

  Scenario: A menu item that does not exist
    Fails with: Expected a sidebar menu item "Billing" on the page, but there is none.
    Given I am on "/index.html"
    When I expand the "Billing" sidebar menu item

  Scenario: An item that is not active
    Fails with: Expected the "Components" sidebar menu item to be active, but it is not active.
    Given I am on "/index.html"
    Then the "Components" sidebar menu item should be active
