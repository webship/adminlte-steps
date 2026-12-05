@cards
Feature: The tools of a card
  A card collapses to its header and expands again, fills the window and comes back, and is removed from view.

  @critical
  Scenario: A card collapses and expands
    Given I am on "/index.html"
    Then the "Sales" card should be expanded
    And the "Sales" card should show "1,284 orders"
    When I collapse the "Sales" card
    Then the "Sales" card should be collapsed
    And the "Sales" card should not show "1,284 orders"
    When I expand the "Sales" card
    Then the "Sales" card should be expanded

  Scenario: A card that starts collapsed
    Given I am on "/index.html"
    Then the "Visitors" card should be collapsed
    When I expand the "Visitors" card
    Then the "Visitors" card should show "9,310"

  Scenario: A card fills the window and comes back
    Given I am on "/cards.html"
    When I maximize the "Wind" card
    Then the "Wind" card should be maximized
    When I restore the "Wind" card
    Then the "Wind" card should be expanded

  Scenario: A card is removed from view
    Given I am on "/cards.html"
    Then the "Rainfall" card should be shown
    When I remove the "Rainfall" card
    Then the "Rainfall" card should not be shown
    And the "Wind" card should be shown
