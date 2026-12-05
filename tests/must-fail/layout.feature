@must-fail
Feature: Assertions on the sidebar, full screen, the color mode and the theme that must fail
  Each scenario asserts something that is not true on the demo site, at its last step.

  Scenario: An expanded sidebar is not collapsed
    Fails with: Expected the sidebar to be collapsed, but it is expanded
    Given I am on "/index.html"
    Then the sidebar should be collapsed

  Scenario: A collapsed sidebar is not expanded
    Fails with: Expected the sidebar to be expanded, but it is collapsed
    Given I am on "/index.html"
    When I collapse the sidebar
    Then the sidebar should be expanded

  Scenario: A page without a sidebar
    Fails with: Could not collapse the sidebar: the page has none.
    Given I am on "/no-sidebar.html"
    When I collapse the sidebar

  Scenario: The page is not in full screen
    Fails with: Expected the page to be in full screen, but it is not in full screen.
    Given I am on "/index.html"
    Then the page should be in full screen

  Scenario: The page is in full screen
    Fails with: Expected the page not to be in full screen, but it is in full screen.
    Given I am on "/index.html"
    When I enter full screen
    Then the page should not be in full screen

  @lte4
  Scenario: A color mode the switcher does not have
    Fails with: Could not switch the dashboard's color mode to "Sepia": the switcher has no such mode.
    Given I am on "/index.html"
    When I switch the dashboard's color mode to "Sepia"

  @lte4
  Scenario: Another color mode
    Fails with: Expected the dashboard's color mode to be "dark", but the page is drawn in
    Given I am on "/index.html"
    When I switch the dashboard's color mode to "Light"
    Then the dashboard's color mode should be "dark"

  @lte3
  Scenario: The color mode switcher on AdminLTE 3.2
    Fails with: Could not switch the dashboard's color mode to "Dark": the page has no color mode switcher.
    Given I am on "/index.html"
    When I switch the dashboard's color mode to "Dark"

  @lte3
  Scenario: A color mode on AdminLTE 3.2
    Fails with: Expected the dashboard's color mode to be "dark", but the page is drawn in "no mode
    Given I am on "/index.html"
    Then the dashboard's color mode should be "dark"

  @lte4
  Scenario: Another version of the theme
    Fails with: Expected the page to use AdminLTE's style sheet at version "3.2", but it uses "4.10.4".
    Given I am on "/index.html"
    Then the page should use the dashboard theme at version "3.2"

  @lte3
  Scenario: Another version of the theme on the 3.2 pages
    Fails with: Expected the page to use AdminLTE's style sheet at version "4", but it uses "3.2.0".
    Given I am on "/index.html"
    Then the page should use the dashboard theme at version "4"

  @lte4
  Scenario: A style sheet whose banner was stripped
    Fails with: /css/adminlte-no-banner.min.css was stripped, so its version cannot be read.
    Given I am on "/no-banner.html"
    Then the page should use the dashboard theme at version "4"
