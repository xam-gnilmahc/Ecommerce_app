package com.myecommerceapp

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "MyEcommerceApp"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    // App was closed and the user tapped a notification: read the order id first.
    orderIdToLink(intent)
    super.onCreate(savedInstanceState)
  }

  override fun onNewIntent(intent: Intent) {
    // App was open or in the background and the user tapped a notification.
    orderIdToLink(intent)
    super.onNewIntent(intent)
    setIntent(intent)
  }

  // A push notification has an "orderId" extra. Turn it into a link that JS can read:
  // myecommerceapp://order/123
  private fun orderIdToLink(intent: Intent?) {
    if (intent == null) return
    val extras = intent.extras ?: return
    val orderId = extras.getString("orderId") ?: return
    if (orderId.isEmpty()) return
    extras.remove("orderId") // use it only once
    intent.data = Uri.parse("myecommerceapp://order/$orderId")
    intent.action = Intent.ACTION_VIEW
  }
}
