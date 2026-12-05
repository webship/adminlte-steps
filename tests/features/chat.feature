@chat
Feature: The contacts of a chat
  The contacts pane slides over the messages and away again.

  @critical
  Scenario: The contacts open and close
    Given I am on "/chat.html"
    Then the contacts of the "Team chat" chat should be hidden
    And the "Team chat" card should show "The tide gauge is back online."
    When I open the contacts of the "Team chat" chat
    Then the contacts of the "Team chat" chat should be shown
    When I close the contacts of the "Team chat" chat
    Then the contacts of the "Team chat" chat should be hidden
