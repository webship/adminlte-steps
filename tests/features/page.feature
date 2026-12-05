@page
Feature: The frame of the dashboard
  Full screen with the page's own toggle, the color mode (AdminLTE 4 only), and the theme's style sheet of each version.

  Scenario: Full screen and back
    Given I am on "/index.html"
    Then the page should not be in full screen
    When I enter full screen
    Then the page should be in full screen
    When I leave full screen
    Then the page should not be in full screen

  @lte4 @critical
  Scenario: The color mode switches to dark and back to light
    Given I am on "/index.html"
    When I switch the dashboard's color mode to "Dark"
    Then the dashboard's color mode should be "dark"
    When I switch the dashboard's color mode to "Light"
    Then the dashboard's color mode should be "light"

  @lte4 @critical
  Scenario: A page loads the style sheet of AdminLTE 4
    Given I am on "/index.html"
    Then the page should use the dashboard theme
    And the page should use the dashboard theme at version "4"
    And the page should use the dashboard theme at version "4.10.4"

  @lte3
  Scenario: A page loads the style sheet of AdminLTE 3.2
    Given I am on "/index.html"
    Then the page should use the dashboard theme at version "3.2"
    And the page should use the dashboard theme at version "3.2.0"

  @lte4
  Scenario: The dashboard passes an accessibility audit
    Given I am on "/index.html"
    Then the page should have no serious accessibility violations
