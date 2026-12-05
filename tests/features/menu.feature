@menu
Feature: The tree menu of the sidebar
  An item with a submenu slides it open and shut; the item of the current page is active, and so is the item whose
  submenu holds it.

  @critical
  Scenario: An item opens and closes its submenu
    Given I am on "/index.html"
    Then the "Reports" sidebar menu item should be collapsed
    And the "Dashboard" sidebar menu item should be active
    When I expand the "Reports" sidebar menu item
    Then the "Reports" sidebar menu item should be expanded
    When I expand the "Settings" sidebar menu item
    Then the "Settings" sidebar menu item should be expanded
    And the "Reports" sidebar menu item should be expanded
    When I collapse the "Reports" sidebar menu item
    Then the "Reports" sidebar menu item should be collapsed

  Scenario: The page in a submenu opens it and is active
    Given I am on "/cards.html"
    Then the "Reports" sidebar menu item should be expanded
    And the "Cards" sidebar menu item should be active
    And the "Reports" sidebar menu item should be active
    And the "Dashboard" sidebar menu item should not be active
